import { describe, expect, it } from "vitest";
import { structuredOutputSchema } from "../domain/structuredOutput.js";

describe("structuredOutputSchema", () => {
  it("accepts a valid payload", () => {
    const parsed = structuredOutputSchema.parse({
      reply: "Hola, te ayudo con eso.",
      intent: "info",
      leadData: {
        productType: "auto_nuevo"
      },
      leadScore: 40,
      leadStatus: "qualifying",
      shouldCallTool: true,
      toolName: "getProductInfo",
      toolArgs: { productType: "auto_nuevo" },
      reasoningSummary: "Solicita informacion del producto."
    });

    expect(parsed.leadScore).toBe(40);
  });

  it("rejects tool invocations without arguments", () => {
    expect(() =>
      structuredOutputSchema.parse({
        reply: "Hola",
        intent: "info",
        leadData: {},
        leadScore: 10,
        leadStatus: "new",
        shouldCallTool: true,
        toolName: "getProductInfo",
        reasoningSummary: "Faltan argumentos."
      })
    ).toThrow();
  });

  it("normalizes null optional fields from local models", () => {
    const parsed = structuredOutputSchema.parse({
      reply: "Solo necesito tu presupuesto aproximado.",
      intent: "unknown",
      leadData: {
        name: null,
        phone: null,
        budget: null,
        productType: null
      },
      leadScore: 15,
      leadStatus: "new",
      shouldCallTool: false,
      toolName: null,
      toolArgs: null,
      reasoningSummary: "Aun no hay datos concretos."
    });

    expect(parsed.leadData).toEqual({});
    expect(parsed.toolName).toBeUndefined();
    expect(parsed.toolArgs).toBeUndefined();
  });

  it("normalizes budget when the model returns it as a string", () => {
    const parsed = structuredOutputSchema.parse({
      reply: "Gracias, continuo con la calificacion.",
      intent: "info",
      leadData: {
        budget: "250 mil"
      },
      leadScore: 25,
      leadStatus: "qualifying",
      shouldCallTool: false,
      reasoningSummary: "Se detecta presupuesto capturado."
    });

    expect(parsed.leadData.budget).toBe(250000);
  });

  it("fills reasoningSummary when the model omits it", () => {
    const parsed = structuredOutputSchema.parse({
      reply: "Hola, te ayudo con eso.",
      intent: "info",
      leadData: {},
      leadScore: 10,
      leadStatus: "new",
      shouldCallTool: false
    });

    expect(parsed.reasoningSummary).toBe("Model omitted reasoning summary.");
  });

  it("normalizes invalid placeholder tool names to undefined", () => {
    const parsed = structuredOutputSchema.parse({
      reply: "Hola, te ayudo con eso.",
      intent: "unknown",
      leadData: {},
      leadScore: 5,
      leadStatus: "new",
      shouldCallTool: false,
      toolName: "unknown",
      reasoningSummary: "No se requiere tool."
    });

    expect(parsed.toolName).toBeUndefined();
  });
});
