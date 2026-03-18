import { describe, expect, it } from "vitest";
import { summarizeConversation } from "../memory/conversationSummarizer.js";
import { MessageRecord } from "../domain/message.js";
import { LeadRecord } from "../domain/lead.js";

describe("summarizeConversation", () => {
  it("builds a compact summary with objections and next step", () => {
    const messages: MessageRecord[] = [
      {
        id: 1,
        conversationId: 1,
        userId: "u1",
        role: "user",
        content: "Hola, solo estoy viendo opciones para auto usado",
        structuredOutputJson: null,
        createdAt: new Date().toISOString()
      }
    ];

    const lead: LeadRecord = {
      id: 1,
      userId: "u1",
      name: null,
      phone: null,
      budget: null,
      productType: "auto_usado",
      leadScore: 20,
      leadStatus: "qualifying",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const summary = summarizeConversation({ previousSummary: null, messages, lead });

    expect(summary).toContain("solo estoy viendo");
    expect(summary).toContain("producto=auto_usado");
  });
});
