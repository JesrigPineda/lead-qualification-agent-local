import { z } from "zod";

const optionalNullableString = z.preprocess(
  (value) => (value === null ? undefined : value),
  z.string().min(1).optional()
);

const optionalNullableNumber = z.preprocess(
  (value) => {
    if (value === null || value === undefined || value === "") {
      return undefined;
    }

    if (typeof value === "string") {
      const normalized = value.trim().toLowerCase().replace(/,/g, "");
      const milMatch = normalized.match(/^(\d+(?:\.\d+)?)\s*mil$/);
      if (milMatch) {
        return Number(milMatch[1]) * 1000;
      }

      const numericValue = Number(normalized);
      return Number.isFinite(numericValue) ? numericValue : value;
    }

    return value;
  },
  z.number().finite().nonnegative().optional()
);

export const leadStatusSchema = z.enum([
  "new",
  "qualifying",
  "qualified",
  "not_qualified",
  "handoff_required"
]);

export const leadDataSchema = z.preprocess(
  (value) => (value === null ? {} : value),
  z.object({
    name: optionalNullableString,
    phone: optionalNullableString,
    budget: optionalNullableNumber,
    productType: optionalNullableString
  })
);

export const leadRecordSchema = z.object({
  id: z.number().int().positive(),
  userId: z.string().min(1),
  name: z.string().nullable(),
  phone: z.string().nullable(),
  budget: z.number().nullable(),
  productType: z.string().nullable(),
  leadScore: z.number().int().min(0).max(100),
  leadStatus: leadStatusSchema,
  createdAt: z.string(),
  updatedAt: z.string()
});

export type LeadStatus = z.infer<typeof leadStatusSchema>;
export type LeadData = z.infer<typeof leadDataSchema>;
export type LeadRecord = z.infer<typeof leadRecordSchema>;
