import { DatabaseSync } from "node:sqlite";
import { ConversationSummaryRecord, conversationSummaryRecordSchema } from "../../domain/summary.js";
import { nowIso } from "../../utils/time.js";

type SummaryRow = {
  id: number;
  user_id: string;
  summary: string;
  updated_at: string;
};

function mapRow(row: SummaryRow): ConversationSummaryRecord {
  return conversationSummaryRecordSchema.parse({
    id: row.id,
    userId: row.user_id,
    summary: row.summary,
    updatedAt: row.updated_at
  });
}

export class SummaryRepository {
  constructor(private readonly db: DatabaseSync) {}

  getByUserId(userId: string): ConversationSummaryRecord | null {
    const row = this.db
      .prepare("SELECT id, user_id, summary, updated_at FROM conversation_summaries WHERE user_id = ?")
      .get(userId) as SummaryRow | undefined;
    return row ? mapRow(row) : null;
  }

  upsert(userId: string, summary: string): ConversationSummaryRecord {
    const existing = this.getByUserId(userId);
    const updatedAt = nowIso();

    if (!existing) {
      const result = this.db
        .prepare("INSERT INTO conversation_summaries (user_id, summary, updated_at) VALUES (?, ?, ?)")
        .run(userId, summary, updatedAt);

      return conversationSummaryRecordSchema.parse({
        id: Number(result.lastInsertRowid),
        userId,
        summary,
        updatedAt
      });
    }

    this.db
      .prepare("UPDATE conversation_summaries SET summary = ?, updated_at = ? WHERE user_id = ?")
      .run(summary, updatedAt, userId);

    return conversationSummaryRecordSchema.parse({
      id: existing.id,
      userId,
      summary,
      updatedAt
    });
  }
}
