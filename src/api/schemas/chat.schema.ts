import { z } from "zod";

export const chatRequestSchema = z.object({
  userId: z.string().min(1),
  message: z.string().min(1)
});

export const chatResponseSchema = z.object({
  userId: z.string(),
  reply: z.string(),
  structuredOutput: z.record(z.unknown()),
  summary: z.string()
});
