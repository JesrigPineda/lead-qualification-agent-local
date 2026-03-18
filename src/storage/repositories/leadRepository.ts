import { DatabaseSync } from "node:sqlite";
import { LeadData, LeadRecord, LeadStatus, leadRecordSchema } from "../../domain/lead.js";
import { nowIso } from "../../utils/time.js";

type LeadRow = {
  id: number;
  user_id: string;
  name: string | null;
  phone: string | null;
  budget: number | null;
  product_type: string | null;
  lead_score: number;
  lead_status: LeadStatus;
  created_at: string;
  updated_at: string;
};

function mapRow(row: LeadRow): LeadRecord {
  return leadRecordSchema.parse({
    id: row.id,
    userId: row.user_id,
    name: row.name,
    phone: row.phone,
    budget: row.budget,
    productType: row.product_type,
    leadScore: row.lead_score,
    leadStatus: row.lead_status,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  });
}

export class LeadRepository {
  constructor(private readonly db: DatabaseSync) {}

  getByUserId(userId: string): LeadRecord | null {
    const row = this.db
      .prepare(`
        SELECT id, user_id, name, phone, budget, product_type, lead_score, lead_status, created_at, updated_at
        FROM leads
        WHERE user_id = ?
      `)
      .get(userId) as LeadRow | undefined;
    return row ? mapRow(row) : null;
  }

  upsert(userId: string, input: LeadData & { leadScore: number; leadStatus: LeadStatus }): LeadRecord {
    const existing = this.getByUserId(userId);
    const now = nowIso();

    if (!existing) {
      const result = this.db
        .prepare(`
          INSERT INTO leads (
            user_id, name, phone, budget, product_type, lead_score, lead_status, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .run(
          userId,
          input.name ?? null,
          input.phone ?? null,
          input.budget ?? null,
          input.productType ?? null,
          input.leadScore,
          input.leadStatus,
          now,
          now
        );

      return leadRecordSchema.parse({
        id: Number(result.lastInsertRowid),
        userId,
        name: input.name ?? null,
        phone: input.phone ?? null,
        budget: input.budget ?? null,
        productType: input.productType ?? null,
        leadScore: input.leadScore,
        leadStatus: input.leadStatus,
        createdAt: now,
        updatedAt: now
      });
    }

    const merged = {
      name: input.name ?? existing.name ?? null,
      phone: input.phone ?? existing.phone ?? null,
      budget: input.budget ?? existing.budget ?? null,
      productType: input.productType ?? existing.productType ?? null,
      leadScore: input.leadScore,
      leadStatus: input.leadStatus
    };

    this.db
      .prepare(`
        UPDATE leads
        SET name = ?, phone = ?, budget = ?, product_type = ?, lead_score = ?, lead_status = ?, updated_at = ?
        WHERE user_id = ?
      `)
      .run(
        merged.name,
        merged.phone,
        merged.budget,
        merged.productType,
        merged.leadScore,
        merged.leadStatus,
        now,
        userId
      );

    return leadRecordSchema.parse({
      id: existing.id,
      userId,
      name: merged.name,
      phone: merged.phone,
      budget: merged.budget,
      productType: merged.productType,
      leadScore: merged.leadScore,
      leadStatus: merged.leadStatus,
      createdAt: existing.createdAt,
      updatedAt: now
    });
  }
}
