import { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it } from "vitest";
import { runMigrations } from "../storage/migrations.js";
import { ConversationRepository } from "../storage/repositories/conversationRepository.js";

describe("ConversationRepository", () => {
  let db: DatabaseSync;

  afterEach(() => {
    db?.close();
  });

  it("creates and fetches a conversation by user id", () => {
    db = new DatabaseSync(":memory:");
    runMigrations(db);
    const repository = new ConversationRepository(db);

    const created = repository.getOrCreate("abc123");
    const fetched = repository.getByUserId("abc123");

    expect(created.userId).toBe("abc123");
    expect(fetched?.id).toBe(created.id);
  });
});
