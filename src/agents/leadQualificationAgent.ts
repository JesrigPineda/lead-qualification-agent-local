import { ConversationMemory } from "../memory/conversationMemory.js";
import { ConversationRepository } from "../storage/repositories/conversationRepository.js";
import { MessageRepository } from "../storage/repositories/messageRepository.js";
import { LeadRepository } from "../storage/repositories/leadRepository.js";
import { HandoffRepository } from "../storage/repositories/handoffRepository.js";
import { SummaryRepository } from "../storage/repositories/summaryRepository.js";
import { LLMProvider } from "../llm/LLMProvider.js";
import { ToolRegistry } from "../tools/index.js";
import { buildSystemPrompt, buildUserPrompt } from "./promptBuilder.js";
import { composeAssistantReply } from "./responseInterpreter.js";
import { StructuredOutput } from "../domain/structuredOutput.js";
import { extractConversationSignals } from "./leadSignalExtractor.js";
import { guardStructuredOutput } from "./outputGuard.js";
import { getProductInfo } from "../tools/getProductInfo.js";

export type ChatResult = {
  userId: string;
  reply: string;
  structuredOutput: StructuredOutput;
  summary: string;
};

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function isLeadComplete(leadData: StructuredOutput["leadData"]): boolean {
  return Boolean(leadData.name && leadData.phone && leadData.budget && leadData.productType);
}

function wantsApproximateQuote(message: string): boolean {
  const normalized = normalizeText(message);
  return [
    "aproximada",
    "aprox",
    "cotizacion",
    "cotizacion aproximada",
    "automatica",
    "automatica",
    "cuales son",
    "si",
    "si?"
  ].some((term) => normalized.includes(term));
}

function wantsHumanHandoff(message: string): boolean {
  const normalized = normalizeText(message);
  return ["asesor", "humano", "persona", "agente"].some((term) => normalized.includes(term));
}

function parseReferenceRate(rawRate: string): number {
  const match = rawRate.match(/(\d+(?:\.\d+)?)/);
  return match ? Number(match[1]) : 0;
}

function parseSuggestedMonths(rawTerm: string): number {
  const matches = [...rawTerm.matchAll(/(\d+)/g)].map((entry) => Number(entry[1]));
  if (matches.length >= 2) {
    return Math.round((matches[0] + matches[1]) / 2);
  }
  return matches[0] ?? 36;
}

function buildSafeLeadData(input: {
  persisted: {
    name?: string;
    phone?: string;
    budget?: number;
    productType?: string;
  };
  modelLeadData: StructuredOutput["leadData"];
  signalLeadData: {
    name?: string;
    phone?: string;
    budget?: number;
    productType?: string;
  };
}) {
  return {
    name: input.signalLeadData.name ?? input.persisted.name,
    phone: input.signalLeadData.phone ?? input.persisted.phone,
    budget: input.signalLeadData.budget ?? input.modelLeadData.budget ?? input.persisted.budget,
    productType: input.signalLeadData.productType ?? input.modelLeadData.productType ?? input.persisted.productType
  };
}

export class LeadQualificationAgent {
  private readonly tools: ToolRegistry;
  private readonly memory: ConversationMemory;

  constructor(
    private readonly llmProvider: LLMProvider,
    private readonly conversationRepository: ConversationRepository,
    private readonly messageRepository: MessageRepository,
    private readonly leadRepository: LeadRepository,
    handoffRepository: HandoffRepository,
    summaryRepository: SummaryRepository,
    maxHistoryMessages: number
  ) {
    this.tools = new ToolRegistry(leadRepository, handoffRepository);
    this.memory = new ConversationMemory(
      messageRepository,
      summaryRepository,
      leadRepository,
      maxHistoryMessages
    );
  }

  async chat(userId: string, message: string): Promise<ChatResult> {
    const conversation = this.conversationRepository.getOrCreate(userId);
    const currentLead = this.leadRepository.getByUserId(userId);
    this.messageRepository.create({
      conversationId: conversation.id,
      userId,
      role: "user",
      content: message
    });
    this.conversationRepository.touch(userId);

    const { recentMessages, summary } = this.memory.getRecentContext(userId);
    const structuredOutput = await this.llmProvider.generateStructuredResponse({
      systemPrompt: buildSystemPrompt(),
      userPrompt: buildUserPrompt({
        userId,
        summary,
        currentLead,
        recentMessages,
        message
      })
    });
    const signals = extractConversationSignals(message);
    const mergedLeadData = buildSafeLeadData({
      persisted: {
        name: currentLead?.name ?? undefined,
        phone: currentLead?.phone ?? undefined,
        budget: currentLead?.budget ?? undefined,
        productType: currentLead?.productType ?? undefined
      },
      modelLeadData: structuredOutput.leadData,
      signalLeadData: Object.fromEntries(
        Object.entries(signals.inferredLeadData).filter(([, value]) => value !== undefined)
      )
    });
    const normalizedOutput: StructuredOutput = {
      ...structuredOutput,
      leadData: mergedLeadData
    };
    const guardedOutput = guardStructuredOutput(normalizedOutput, {
      name: currentLead?.name ?? undefined,
      phone: currentLead?.phone ?? undefined,
      budget: currentLead?.budget ?? undefined,
      productType: currentLead?.productType ?? undefined
    });
    let finalOutput = guardedOutput;

    if (isLeadComplete(guardedOutput.leadData)) {
      if (wantsHumanHandoff(message)) {
        finalOutput = {
          ...guardedOutput,
          leadStatus: "handoff_required",
          shouldCallTool: true,
          toolName: "handoffToHuman",
          toolArgs: {
            reason: "El usuario solicito apoyo humano despues de completar la calificacion base."
          },
          reply: "Perfecto. Ya tengo tus datos base y voy a registrar el seguimiento con un asesor humano.",
          reasoningSummary: "Lead completo y solicitud explicita de asesor humano."
        };
      } else if (wantsApproximateQuote(message) && guardedOutput.leadData.productType && guardedOutput.leadData.budget) {
        const productInfo = getProductInfo(guardedOutput.leadData.productType);
        finalOutput = {
          ...guardedOutput,
          intent: "quote",
          shouldCallTool: true,
          toolName: "estimateMonthlyPayment",
          toolArgs: {
            amount: guardedOutput.leadData.budget,
            months: parseSuggestedMonths(productInfo.plazoSugerido),
            rate: parseReferenceRate(productInfo.tasaReferencial)
          },
          reply: `Con tus datos ya puedo darte una cotizacion aproximada para ${productInfo.nombre}.`,
          reasoningSummary: "Lead completo y solicitud de cotizacion aproximada; se usa plazo y tasa referencial del producto."
        };
      }
    }

    const toolResult = this.tools.execute(userId, finalOutput);

    if (finalOutput.toolName !== "createLeadRecord") {
      this.leadRepository.upsert(userId, {
        ...finalOutput.leadData,
        leadScore: finalOutput.leadScore,
        leadStatus: finalOutput.leadStatus
      });
    }

    if (finalOutput.leadStatus === "handoff_required" && finalOutput.toolName !== "handoffToHuman") {
      this.tools.execute(userId, {
        ...finalOutput,
        shouldCallTool: true,
        toolName: "handoffToHuman",
        toolArgs: { reason: finalOutput.reasoningSummary }
      });
    }

    const reply = composeAssistantReply(finalOutput, toolResult);
    this.messageRepository.create({
      conversationId: conversation.id,
      userId,
      role: "assistant",
      content: reply,
      structuredOutputJson: JSON.stringify(finalOutput)
    });
    this.conversationRepository.touch(userId);

    const refreshedSummary = this.memory.refreshSummary(userId);

    return {
      userId,
      reply,
      structuredOutput: finalOutput,
      summary: refreshedSummary
    };
  }
}
