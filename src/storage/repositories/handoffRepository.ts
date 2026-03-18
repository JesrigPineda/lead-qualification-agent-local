import { DatabaseSync } from "node:sqlite";
import { HandoffRecord, handoffRecordSchema } from "../../domain/summary.js";
import { nowIso } from "../../utils/time.js";

type HandoffRow = {
  id: number;
  user_id: string;
  reason: string;
  created_at: string;
};

function mapRow(row: HandoffRow): HandoffRecord {
  return handoffRecordSchema.parse({
    id: row.id,
    userId: row.user_id,
    reason: row.reason,
    createdAt: row.created_at
  });
}

export class HandoffRepository {
  constructor(private readonly db: DatabaseSync) {}

  create(userId: string, reason: string): HandoffRecord {
    const createdAt = nowIso();
    const result = this.db
      .prepare("INSERT INTO handoffs (user_id, reason, created_at) VALUES (?, ?, ?)")
      .run(userId, reason, createdAt);

    return handoffRecordSchema.parse({
      id: Number(result.lastInsertRowid),
      userId,
      reason,
      createdAt
    });
  }

  listByUserId(userId: string): HandoffRecord[] {
    const rows = this.db
      .prepare("SELECT id, user_id, reason, created_at FROM handoffs WHERE user_id = ? ORDER BY id ASC")
      .all(userId) as HandoffRow[];
    return rows.map(mapRow);
  }
}
