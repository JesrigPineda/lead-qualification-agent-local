import { LeadData, LeadStatus } from "../domain/lead.js";
import { StructuredOutput } from "../domain/structuredOutput.js";

const prohibitedPromptTerms = [
  "correo",
  "email",
  "e-mail",
  "direccion",
  "domicilio",
  "residencia",
  "residencial",
  "mensual",
  "mensualidad",
  "cada mes",
  "mes",
  "meses",
  "financiamiento",
  "ano",
  "anio",
  "tasa",
  "interes",
  "plazo"
];

function mergeLeadData(existing: LeadData, incoming: LeadData): LeadData {
  return {
    name: incoming.name ?? existing.name,
    phone: incoming.phone ?? existing.phone,
    budget: incoming.budget ?? existing.budget,
    productType: incoming.productType ?? existing.productType
  };
}

function missingFields(leadData: LeadData): Array<keyof LeadData> {
  return (["name", "phone", "budget", "productType"] as const).filter((field) => leadData[field] == null);
}

function nextQuestionFor(field: keyof LeadData): string {
  switch (field) {
    case "name":
      return "Para continuar, comparteme tu nombre completo.";
    case "phone":
      return "Para continuar, comparteme tu numero de telefono.";
    case "budget":
      return "Para continuar, cual es el monto total o presupuesto aproximado que buscas financiar en pesos mexicanos?";
    case "productType":
      return "Que producto te interesa: auto nuevo, auto usado o refinanciamiento?";
    default:
      return "Comparteme el siguiente dato mas importante para continuar.";
  }
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function containsProhibitedTerm(reply: string): boolean {
  const normalized = normalizeText(reply);
  return prohibitedPromptTerms.some((term) => normalized.includes(term));
}

function inferRequestedField(reply: string): keyof LeadData | null {
  const normalized = normalizeText(reply);

  if (normalized.includes("telefono") || normalized.includes("celular") || normalized.includes("numero")) {
    return "phone";
  }

  if (normalized.includes("presupuesto") || normalized.includes("monto")) {
    return "budget";
  }

  if (normalized.includes("nombre")) {
    return "name";
  }

  if (
    normalized.includes("nuevo") ||
    normalized.includes("usado") ||
    normalized.includes("seminuevo") ||
    normalized.includes("refinanciamiento") ||
    normalized.includes("producto")
  ) {
    return "productType";
  }

  return null;
}

export function guardStructuredOutput(
  output: StructuredOutput,
  persistedLeadData: LeadData
): StructuredOutput {
  const mergedLeadData = mergeLeadData(persistedLeadData, output.leadData);
  const missing = missingFields(mergedLeadData);
  const requestedField = inferRequestedField(output.reply);

  if (missing.length === 0) {
    return {
      ...output,
      leadData: mergedLeadData,
      leadStatus: output.leadStatus === "handoff_required" ? "handoff_required" : ("qualified" as LeadStatus),
      shouldCallTool: false,
      toolName: undefined,
      toolArgs: undefined,
      reply: containsProhibitedTerm(output.reply) || requestedField !== null
        ? "Ya tengo tus datos principales: nombre, telefono, presupuesto y tipo de producto. Si quieres, sigo con una cotizacion aproximada o te paso con un asesor humano."
        : output.reply
    };
  }

  if (requestedField && mergedLeadData[requestedField] != null) {
    const nextMissingField = missing.find((field) => field !== requestedField) ?? missing[0];
    return {
      ...output,
      leadData: mergedLeadData,
      shouldCallTool: false,
      toolName: undefined,
      toolArgs: undefined,
      leadStatus: output.leadStatus === "qualified" ? "qualifying" : output.leadStatus,
      reply: nextQuestionFor(nextMissingField)
    };
  }

  if (containsProhibitedTerm(output.reply)) {
    return {
      ...output,
      leadData: mergedLeadData,
      shouldCallTool: false,
      toolName: undefined,
      toolArgs: undefined,
      leadStatus: output.leadStatus === "qualified" ? "qualifying" : output.leadStatus,
      reply: nextQuestionFor(missing[0])
    };
  }

  if (requestedField === null || requestedField !== missing[0]) {
    return {
      ...output,
      leadData: mergedLeadData,
      shouldCallTool: false,
      toolName: undefined,
      toolArgs: undefined,
      leadStatus: output.leadStatus === "qualified" ? "qualifying" : output.leadStatus,
      reply: nextQuestionFor(missing[0])
    };
  }

  return {
    ...output,
    leadData: mergedLeadData
  };
}
