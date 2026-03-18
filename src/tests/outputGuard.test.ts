import { describe, expect, it } from "vitest";
import { guardStructuredOutput } from "../agents/outputGuard.js";
import { StructuredOutput } from "../domain/structuredOutput.js";

describe("guardStructuredOutput", () => {
  it("overrides prohibited follow-up questions when the lead is already complete", () => {
    const output: StructuredOutput = {
      reply: "¿Cual es la tasa de interes que esta buscando para su credito automotriz?",
      intent: "quote",
      leadData: {},
      leadScore: 65,
      leadStatus: "qualifying",
      shouldCallTool: false,
      reasoningSummary: "Quiere seguir con cotizacion."
    };

    const guarded = guardStructuredOutput(output, {
      name: "Jesond Pineda",
      phone: "7418529637",
      budget: 250000,
      productType: "auto_usado"
    });

    expect(guarded.leadStatus).toBe("qualified");
    expect(guarded.reply).toContain("Ya tengo tus datos principales");
  });

  it("redirects repeated requests for already captured fields", () => {
    const output: StructuredOutput = {
      reply: "Podrias proporcionarme tu numero de telefono para continuar?",
      intent: "info",
      leadData: {},
      leadScore: 45,
      leadStatus: "qualifying",
      shouldCallTool: false,
      reasoningSummary: "Necesita avanzar con la captura."
    };

    const guarded = guardStructuredOutput(output, {
      name: "Jesond Pineda",
      phone: "7534218639",
      budget: 250000,
      productType: undefined
    });

    expect(guarded.reply).toContain("Que producto te interesa");
    expect(guarded.toolName).toBeUndefined();
  });

  it("handles accented repeated requests for phone", () => {
    const output: StructuredOutput = {
      reply: "Para poder asistirte mejor, podrias proporcionarme tu numero de telefono?",
      intent: "info",
      leadData: {},
      leadScore: 45,
      leadStatus: "qualifying",
      shouldCallTool: false,
      reasoningSummary: "Necesita avanzar con la captura."
    };

    const guarded = guardStructuredOutput(output, {
      name: "Jesond Pineda",
      phone: "7894561231",
      budget: 250000,
      productType: undefined
    });

    expect(guarded.reply).toContain("Que producto te interesa");
  });

  it("blocks address requests after base qualification is complete", () => {
    const output: StructuredOutput = {
      reply: "Podrias proporcionar tu direccion de residencia para finalizar los detalles del credito?",
      intent: "info",
      leadData: {},
      leadScore: 70,
      leadStatus: "qualified",
      shouldCallTool: false,
      reasoningSummary: "Solicita un dato fuera del flujo base."
    };

    const guarded = guardStructuredOutput(output, {
      name: "Jesond Pineda",
      phone: "7894561232",
      budget: 250000,
      productType: "auto_usado"
    });

    expect(guarded.reply).toContain("Ya tengo tus datos principales");
    expect(guarded.leadStatus).toBe("qualified");
  });

  it("forces the next missing field when the model asks for monthly budget", () => {
    const output: StructuredOutput = {
      reply: "Cual es el presupuesto mensual para el credito?",
      intent: "info",
      leadData: {},
      leadScore: 20,
      leadStatus: "qualifying",
      shouldCallTool: false,
      reasoningSummary: "Solicita presupuesto mensual."
    };

    const guarded = guardStructuredOutput(output, {
      name: undefined,
      phone: undefined,
      budget: undefined,
      productType: undefined
    });

    expect(guarded.reply).toContain("nombre completo");
  });

  it("forces the next missing field when the model asks the wrong captured field", () => {
    const output: StructuredOutput = {
      reply: "Podrias proporcionarme tu numero de contacto para continuar?",
      intent: "info",
      leadData: {},
      leadScore: 40,
      leadStatus: "qualifying",
      shouldCallTool: false,
      reasoningSummary: "Solicita telefono otra vez."
    };

    const guarded = guardStructuredOutput(output, {
      name: "Jesond Pineda",
      phone: "7894561321",
      budget: undefined,
      productType: "auto_usado"
    });

    expect(guarded.reply).toContain("monto total");
  });

  it("blocks month-range requests after base qualification is complete", () => {
    const output: StructuredOutput = {
      reply: "Podrias especificar el rango de meses para tu financiamiento?",
      intent: "quote",
      leadData: {},
      leadScore: 75,
      leadStatus: "qualified",
      shouldCallTool: false,
      reasoningSummary: "Solicita meses despues de la calificacion base."
    };

    const guarded = guardStructuredOutput(output, {
      name: "Jesond Pineda",
      phone: "7984651325",
      budget: 250000,
      productType: "auto_usado"
    });

    expect(guarded.reply).toContain("Ya tengo tus datos principales");
    expect(guarded.leadStatus).toBe("qualified");
  });
});
