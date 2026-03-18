import { z } from "zod";
import { LeadRepository } from "../storage/repositories/leadRepository.js";
import { leadStatusSchema } from "../domain/lead.js";

export const createLeadRecordArgsSchema = z.object({
  userId: z.string().min(1),
  name: z.string().min(1).optional(),
  phone: z.string().min(1).optional(),
  budget: z.number().nonnegative().optional(),
  productType: z.string().min(1).optional(),
  leadScore: z.number().int().min(0).max(100),
  leadStatus: leadStatusSchema
});

export function createLeadRecord(repository: LeadRepository, payload: z.infer<typeof createLeadRecordArgsSchema>) {
  const parsed = createLeadRecordArgsSchema.parse(payload);
  return repository.upsert(parsed.userId, parsed);
}
