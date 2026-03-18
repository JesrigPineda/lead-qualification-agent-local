import { z } from "zod";

export const messageRoleSchema = z.enum(["user", "assistant", "system"]);

export const messageRecordSchema = z.object({
  id: z.number().int().positive(),
  conversationId: z.number().int().positive(),
  userId: z.string().min(1),
  role: messageRoleSchema,
  content: z.string(),
  structuredOutputJson: z.string().nullable(),
  createdAt: z.string()
});

export type MessageRole = z.infer<typeof messageRoleSchema>;
export type MessageRecord = z.infer<typeof messageRecordSchema>;
