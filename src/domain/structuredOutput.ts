import { z } from "zod";
import { leadDataSchema, leadStatusSchema } from "./lead.js";

const toolNameSchema = z.enum([
  "getProductInfo",
  "estimateMonthlyPayment",
  "createLeadRecord",
  "handoffToHuman"
]);

const optionalToolNameSchema = z.preprocess(
  (value) => {
    if (value === null || value === undefined) {
      return undefined;
    }

    if (typeof value === "string") {
      const normalized = value.trim();
      if (normalized.length === 0 || normalized.toLowerCase() === "unknown" || normalized.toLowerCase() === "none") {
        return undefined;
      }
    }

    return value;
  },
  toolNameSchema.optional()
);

const optionalToolArgsSchema = z.preprocess(
  (value) => (value === null ? undefined : value),
  z.record(z.unknown()).optional()
);

const reasoningSummarySchema = z.preprocess(
  (value) => {
    if (value === null || value === undefined) {
      return "Model omitted reasoning summary.";
    }

    if (typeof value === "string" && value.trim().length === 0) {
      return "Model omitted reasoning summary.";
    }

    return value;
  },
  z.string().min(1)
);

export const structuredOutputSchema = z.object({
  reply: z.string().min(1),
  intent: z.enum(["info", "quote", "objection", "unknown"]),
  leadData: leadDataSchema,
  leadScore: z.number().int().min(0).max(100),
  leadStatus: leadStatusSchema,
  shouldCallTool: z.boolean(),
  toolName: optionalToolNameSchema,
  toolArgs: optionalToolArgsSchema,
  reasoningSummary: reasoningSummarySchema
}).superRefine((value, ctx) => {
  if (value.shouldCallTool && !value.toolName) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["toolName"],
      message: "toolName is required when shouldCallTool is true"
    });
  }

  if (value.shouldCallTool && !value.toolArgs) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["toolArgs"],
      message: "toolArgs is required when shouldCallTool is true"
    });
  }
});

export type StructuredOutput = z.infer<typeof structuredOutputSchema>;
