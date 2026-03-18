import { z } from "zod";
import { HandoffRepository } from "../storage/repositories/handoffRepository.js";

const handoffSchema = z.object({
  userId: z.string().min(1),
  reason: z.string().min(1)
});

export function handoffToHuman(repository: HandoffRepository, userId: string, reason: string) {
  const parsed = handoffSchema.parse({ userId, reason });
  return repository.create(parsed.userId, parsed.reason);
}
