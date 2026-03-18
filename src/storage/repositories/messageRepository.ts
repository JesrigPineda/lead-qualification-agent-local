import { DatabaseSync } from "node:sqlite";
import { MessageRecord, MessageRole, messageRecordSchema } from "../../domain/message.js";
import { nowIso } from "../../utils/time.js";

type MessageRow = {
  id: number;
  conversation_id: number;
  user_id: string;
  role: MessageRole;
  content: string;
  structured_output_json: string | null;
  created_at: string;
};

function mapRow(row: MessageRow): MessageRecord {
  return messageRecordSchema.parse({
    id: row.id,
    conversationId: row.conversation_id,
    userId: row.user_id,
    role: row.role,
    content: row.content,
    structuredOutputJson: row.structured_output_json,
    createdAt: row.created_at
  });
}

export class MessageRepository {
  constructor(private readonly db: DatabaseSync) {}

  create(input: {
    conversationId: number;
    userId: string;
    role: MessageRole;
    content: string;
    structuredOutputJson?: string | null;
  }): MessageRecord {
    const createdAt = nowIso();
    const result = this.db
      .prepare(`
        INSERT INTO messages (conversation_id, user_id, role, content, structured_output_json, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `)
      .run(
        input.conversationId,
        input.userId,
        input.role,
        input.content,
        input.structuredOutputJson ?? null,
        createdAt
      );

    return messageRecordSchema.parse({
      id: Number(result.lastInsertRowid),
      conversationId: input.conversationId,
      userId: input.userId,
      role: input.role,
      content: input.content,
      structuredOutputJson: input.structuredOutputJson ?? null,
      createdAt
    });
  }

  listByUserId(userId: string): MessageRecord[] {
    const rows = this.db
      .prepare(`
        SELECT id, conversation_id, user_id, role, content, structured_output_json, created_at
        FROM messages
        WHERE user_id = ?
        ORDER BY id ASC
      `)
      .all(userId) as MessageRow[];
    return rows.map(mapRow);
  }

  listRecentByUserId(userId: string, limit: number): MessageRecord[] {
    const rows = this.db
      .prepare(`
        SELECT id, conversation_id, user_id, role, content, structured_output_json, created_at
        FROM messages
        WHERE user_id = ?
        ORDER BY id DESC
        LIMIT ?
      `)
      .all(userId, limit) as MessageRow[];
    return rows.reverse().map(mapRow);
  }
}
