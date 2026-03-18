import { StructuredOutput } from "../domain/structuredOutput.js";
import { LeadRepository } from "../storage/repositories/leadRepository.js";
import { HandoffRepository } from "../storage/repositories/handoffRepository.js";
import { createLeadRecord } from "./createLeadRecord.js";
import { estimateMonthlyPayment } from "./estimateMonthlyPayment.js";
import { getProductInfo } from "./getProductInfo.js";
import { handoffToHuman } from "./handoffToHuman.js";

export type ToolExecutionResult =
  | { ok: true; toolName: "getProductInfo"; result: ReturnType<typeof getProductInfo> }
  | { ok: true; toolName: "estimateMonthlyPayment"; result: ReturnType<typeof estimateMonthlyPayment> }
  | { ok: true; toolName: "createLeadRecord"; result: ReturnType<typeof createLeadRecord> }
  | { ok: true; toolName: "handoffToHuman"; result: ReturnType<typeof handoffToHuman> }
  | { ok: false; toolName: StructuredOutput["toolName"]; error: string }
  | null;

export class ToolRegistry {
  constructor(
    private readonly leadRepository: LeadRepository,
    private readonly handoffRepository: HandoffRepository
  ) {}

  execute(userId: string, structuredOutput: StructuredOutput): ToolExecutionResult {
    if (!structuredOutput.shouldCallTool || !structuredOutput.toolName || !structuredOutput.toolArgs) {
      return null;
    }

    switch (structuredOutput.toolName) {
      case "getProductInfo":
        try {
          return {
            ok: true,
            toolName: "getProductInfo",
            result: getProductInfo(String(structuredOutput.toolArgs.productType))
          };
        } catch {
          return {
            ok: false,
            toolName: "getProductInfo",
            error: "Falta o no es valido el tipo de producto."
          };
        }
      case "estimateMonthlyPayment":
        try {
          return {
            ok: true,
            toolName: "estimateMonthlyPayment",
            result: estimateMonthlyPayment(
              Number(structuredOutput.toolArgs.amount),
              Number(structuredOutput.toolArgs.months),
              Number(structuredOutput.toolArgs.rate)
            )
          };
        } catch {
          return {
            ok: false,
            toolName: "estimateMonthlyPayment",
            error: "Faltan datos validos para calcular la mensualidad."
          };
        }
      case "createLeadRecord":
        return {
          ok: true,
          toolName: "createLeadRecord",
          result: createLeadRecord(this.leadRepository, {
            userId,
            name: structuredOutput.leadData.name,
            phone: structuredOutput.leadData.phone,
            budget: structuredOutput.leadData.budget,
            productType: structuredOutput.leadData.productType,
            leadScore: structuredOutput.leadScore,
            leadStatus: structuredOutput.leadStatus
          })
        };
      case "handoffToHuman":
        return {
          ok: true,
          toolName: "handoffToHuman",
          result: handoffToHuman(
            this.handoffRepository,
            userId,
            String(structuredOutput.toolArgs.reason ?? structuredOutput.reasoningSummary)
          )
        };
      default:
        return null;
    }
  }
}
