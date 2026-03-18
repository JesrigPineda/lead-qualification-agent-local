import { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it } from "vitest";
import { buildApp } from "../app.js";
import { runMigrations } from "../storage/migrations.js";
import { LLMProvider, StructuredResponseInput } from "../llm/LLMProvider.js";
import { StructuredOutput } from "../domain/structuredOutput.js";

class FakeProvider implements LLMProvider {
  async generateStructuredResponse(_input: StructuredResponseInput): Promise<StructuredOutput> {
    return {
      reply: "Te puedo ayudar con un credito para auto nuevo. Cual es tu presupuesto aproximado?",
      intent: "info",
      leadData: {
        productType: "auto_nuevo"
      },
      leadScore: 35,
      leadStatus: "qualifying",
      shouldCallTool: true,
      toolName: "getProductInfo",
      toolArgs: {
        productType: "auto_nuevo"
      },
      reasoningSummary: "Solicita informacion y requiere catalogo."
    };
  }
}

describe("/chat route", () => {
  let db: DatabaseSync;

  afterEach(async () => {
    db?.close();
  });

  it("returns a persisted structured response", async () => {
    db = new DatabaseSync(":memory:");
    runMigrations(db);
    const { app } = buildApp({
      db,
      provider: new FakeProvider()
    });

    const response = await app.inject({
      method: "POST",
      url: "/chat",
      payload: {
        userId: "abc123",
        message: "Hola, quiero informacion de un credito para auto"
      }
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.userId).toBe("abc123");
    expect(body.reply).toContain("numero de telefono");
    expect(body.structuredOutput.intent).toBe("info");

    const conversationResponse = await app.inject({
      method: "GET",
      url: "/conversation/abc123"
    });

    expect(conversationResponse.statusCode).toBe(200);
    expect(conversationResponse.json().messages).toHaveLength(2);

    await app.close();
  });
});
