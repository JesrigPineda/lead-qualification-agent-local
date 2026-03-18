import { DatabaseSync } from "node:sqlite";
import { ConversationRecord, conversationRecordSchema } from "../../domain/conversation.js";
import { nowIso } from "../../utils/time.js";

type ConversationRow = {
  id: number;
  user_id: string;
  created_at: string;
  updated_at: string;
};

function mapRow(row: ConversationRow): ConversationRecord {
  return conversationRecordSchema.parse({
    id: row.id,
    userId: row.user_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  });
}

export class ConversationRepository {
  constructor(private readonly db: DatabaseSync) {}

  getByUserId(userId: string): ConversationRecord | null {
    const row = this.db
      .prepare("SELECT id, user_id, created_at, updated_at FROM conversations WHERE user_id = ?")
      .get(userId) as ConversationRow | undefined;
    return row ? mapRow(row) : null;
  }

  getOrCreate(userId: string): ConversationRecord {
    const existing = this.getByUserId(userId);
    if (existing) {
      return existing;
    }

    const now = nowIso();
    const result = this.db
      .prepare("INSERT INTO conversations (user_id, created_at, updated_at) VALUES (?, ?, ?)")
      .run(userId, now, now);

    return conversationRecordSchema.parse({
      id: Number(result.lastInsertRowid),
      userId,
      createdAt: now,
      updatedAt: now
    });
  }

  touch(userId: string): void {
    this.db.prepare("UPDATE conversations SET updated_at = ? WHERE user_id = ?").run(nowIso(), userId);
  }
}
