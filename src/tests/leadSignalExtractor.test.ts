import { describe, expect, it } from "vitest";
import { extractConversationSignals } from "../agents/leadSignalExtractor.js";

describe("extractConversationSignals", () => {
  it("extracts phone, budget and product type from user messages", () => {
    const signals = extractConversationSignals("Busco uno usado, mi presupuesto es 250 mil y mi telefono es 7538529513");
    expect(signals.inferredLeadData.productType).toBe("auto_usado");
    expect(signals.inferredLeadData.budget).toBe(250000);
    expect(signals.inferredLeadData.phone).toBe("7538529513");
  });

  it("does not treat product phrases as a person name", () => {
    const signals = extractConversationSignals("auto usado");
    expect(signals.inferredLeadData.name).toBeUndefined();
    expect(signals.inferredLeadData.productType).toBe("auto_usado");
  });
});
