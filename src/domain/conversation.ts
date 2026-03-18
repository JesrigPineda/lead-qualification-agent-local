import { z } from "zod";
import { leadRecordSchema } from "./lead.js";
import { messageRecordSchema } from "./message.js";
import { handoffRecordSchema } from "./summary.js";

export const conversationRecordSchema = z.object({
  id: z.number().int().positive(),
  userId: z.string().min(1),
  createdAt: z.string(),
  updatedAt: z.string()
});

export const conversationDetailSchema = z.object({
  userId: z.string(),
  messages: z.array(messageRecordSchema),
  summary: z.string().nullable(),
  leadData: leadRecordSchema.nullable(),
  leadScore: z.number().int().min(0).max(100).nullable(),
  leadStatus: z.string().nullable(),
  handoffs: z.array(handoffRecordSchema)
});

export type ConversationRecord = z.infer<typeof conversationRecordSchema>;
export type ConversationDetail = z.infer<typeof conversationDetailSchema>;
