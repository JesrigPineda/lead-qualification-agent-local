import { LeadRecord } from "../domain/lead.js";
import { MessageRecord } from "../domain/message.js";

const objectionPatterns = [
  "solo estoy viendo",
  "no tengo tiempo",
  "no me interesa",
  "quiero saber mensualidad"
];

function detectObjections(messages: MessageRecord[]): string[] {
  const found = new Set<string>();
  for (const message of messages) {
    const content = message.content.toLowerCase();
    for (const pattern of objectionPatterns) {
      if (content.includes(pattern)) {
        found.add(pattern);
      }
    }
  }
  return [...found];
}

function findNextBestQuestion(lead: LeadRecord | null): string {
  if (!lead?.productType) {
    return "Preguntar que tipo de producto necesita.";
  }
  if (!lead.name) {
    return "Pedir nombre del lead.";
  }
  if (!lead.phone) {
    return "Pedir telefono de contacto.";
  }
  if (lead.budget == null) {
    return "Pedir presupuesto aproximado.";
  }
  return "Confirmar si desea continuar con una cotizacion o revision humana.";
}

export function summarizeConversation(input: {
  previousSummary?: string | null;
  messages: MessageRecord[];
  lead: LeadRecord | null;
}): string {
  const recentUserMessages = input.messages
    .filter((message) => message.role === "user")
    .slice(-3)
    .map((message) => message.content.trim())
    .filter(Boolean);

  const intent = recentUserMessages.at(-1) ?? "Sin nueva intencion detectada.";
  const objections = detectObjections(input.messages);
  const parts = [
    input.previousSummary?.trim() ? `Resumen previo: ${input.previousSummary.trim()}` : null,
    `Intencion actual: ${intent}`,
    `Datos capturados: nombre=${input.lead?.name ?? "pendiente"}, telefono=${input.lead?.phone ?? "pendiente"}, presupuesto=${input.lead?.budget ?? "pendiente"}, producto=${input.lead?.productType ?? "pendiente"}`,
    `Objeciones: ${objections.length > 0 ? objections.join(", ") : "ninguna clara"}`,
    `Siguiente mejor pregunta: ${findNextBestQuestion(input.lead)}`,
    `Estado actual del lead: ${input.lead?.leadStatus ?? "new"} con score ${input.lead?.leadScore ?? 0}`
  ];

  return parts.filter(Boolean).join(" | ");
}
