import { z } from "zod";

export const conversationSummaryRecordSchema = z.object({
  id: z.number().int().positive(),
  userId: z.string().min(1),
  summary: z.string(),
  updatedAt: z.string()
});

export const handoffRecordSchema = z.object({
  id: z.number().int().positive(),
  userId: z.string().min(1),
  reason: z.string().min(1),
  createdAt: z.string()
});

export type ConversationSummaryRecord = z.infer<typeof conversationSummaryRecordSchema>;
export type HandoffRecord = z.infer<typeof handoffRecordSchema>;
