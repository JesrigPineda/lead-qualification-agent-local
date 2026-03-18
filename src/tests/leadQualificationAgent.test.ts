import { describe, expect, it } from "vitest";
import { DatabaseSync } from "node:sqlite";
import { LeadQualificationAgent } from "../agents/leadQualificationAgent.js";
import { LLMProvider, StructuredResponseInput } from "../llm/LLMProvider.js";
import { StructuredOutput } from "../domain/structuredOutput.js";
import { runMigrations } from "../storage/migrations.js";
import { ConversationRepository } from "../storage/repositories/conversationRepository.js";
import { MessageRepository } from "../storage/repositories/messageRepository.js";
import { LeadRepository } from "../storage/repositories/leadRepository.js";
import { HandoffRepository } from "../storage/repositories/handoffRepository.js";
import { SummaryRepository } from "../storage/repositories/summaryRepository.js";

class StubProvider implements LLMProvider {
  constructor(private readonly response: StructuredOutput) {}

  async generateStructuredResponse(_input: StructuredResponseInput): Promise<StructuredOutput> {
    return this.response;
  }
}

describe("LeadQualificationAgent", () => {
  it("advances to an approximate quote once the lead is complete", async () => {
    const db = new DatabaseSync(":memory:");
    runMigrations(db);

    const leadRepository = new LeadRepository(db);
    leadRepository.upsert("u1", {
      name: "Jesond Pineda",
      phone: "7894561231",
      budget: 250000,
      productType: "auto_usado",
      leadScore: 70,
      leadStatus: "qualified"
    });

    const agent = new LeadQualificationAgent(
      new StubProvider({
        reply: "Ya tengo tus datos principales: nombre, telefono, presupuesto y tipo de producto. Si quieres, sigo con una cotizacion aproximada o te paso con un asesor humano.",
        intent: "quote",
        leadData: {},
        leadScore: 70,
        leadStatus: "qualified",
        shouldCallTool: false,
        reasoningSummary: "Lead completo."
      }),
      new ConversationRepository(db),
      new MessageRepository(db),
      leadRepository,
      new HandoffRepository(db),
      new SummaryRepository(db),
      10
    );

    const result = await agent.chat("u1", "aproximada");

    expect(result.reply).toContain("cotizacion aproximada");
    expect(result.reply).toContain("Mensualidad aproximada");

    db.close();
  });
});
