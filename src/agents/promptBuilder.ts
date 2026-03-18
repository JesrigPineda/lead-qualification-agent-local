import { MessageRecord } from "../domain/message.js";
import { LeadRecord } from "../domain/lead.js";

const productCatalogSummary = [
  "auto_nuevo: Credito Auto Nuevo, monto $200,000 a $900,000 MXN, plazo 24 a 60 meses, tasa referencial 12.9%, financiamiento para autos nuevos.",
  "auto_usado: Credito Auto Usado, monto $100,000 a $600,000 MXN, plazo 12 a 48 meses, tasa referencial 15.5%, opcion para seminuevos.",
  "refinanciamiento: Refinanciamiento de Auto, monto $80,000 a $500,000 MXN, plazo 12 a 36 meses, tasa referencial 14.2%, mejora flujo mensual."
].join("\n");

export function buildSystemPrompt(): string {
  return `
Eres un agente local de calificacion de leads para creditos automotrices.
Responde siempre en espanol.
No inventes productos, tasas o datos del cliente.
Debes responder breve, natural y util.
Pide solo el siguiente dato mas importante.
Prioriza baja latencia: no repitas contexto ni expliques de mas.
Si detectas frustracion, ambiguedad importante o necesidad humana, usa leadStatus=handoff_required.
Maneja objeciones basicas: "solo estoy viendo", "no tengo tiempo", "no me interesa", "quiero saber mensualidad".
Si el usuario pide informacion de producto o mensualidad, puedes activar una tool.
Devuelve solo JSON valido con esta forma exacta:
{
  "reply": string,
  "intent": "info" | "quote" | "objection" | "unknown",
  "leadData": {
    "name"?: string,
    "phone"?: string,
    "budget"?: number,
    "productType"?: string
  },
  "leadScore": number,
  "leadStatus": "new" | "qualifying" | "qualified" | "not_qualified" | "handoff_required",
  "shouldCallTool": boolean,
  "toolName"?: "getProductInfo" | "estimateMonthlyPayment" | "createLeadRecord" | "handoffToHuman",
  "toolArgs"?: Record<string, unknown>,
  "reasoningSummary": string
}
Reglas:
- leadScore entre 0 y 100.
- Si shouldCallTool=true entonces toolName y toolArgs son obligatorios.
- Usa productType solo con estos valores cuando aplique: auto_nuevo, auto_usado, refinanciamiento.
- No pidas correo electronico.
- No pidas direccion, domicilio o residencia.
- No pidas ano del vehiculo.
- No pidas tasa al usuario. Usa la tasa referencial del catalogo si hace falta una estimacion.
- No pidas plazo como parte de la calificacion base del lead.
- La calificacion base solo necesita: name, phone, budget y productType.
- Cuando esos cuatro datos ya existan, no repitas preguntas; ofrece cotizacion aproximada o handoff humano.
- Para mensualidad usa estimateMonthlyPayment con amount, months y rate.
- Para informacion de catalogo usa getProductInfo con productType.
- Para registrar o actualizar lead usa createLeadRecord.
- Para escalacion usa handoffToHuman con un reason claro.
Catalogo disponible:
${productCatalogSummary}
`.trim();
}

export function buildUserPrompt(input: {
  userId: string;
  summary: string | null;
  recentMessages: MessageRecord[];
  currentLead: LeadRecord | null;
  message: string;
}): string {
  const recentHistory = input.recentMessages.length
    ? input.recentMessages.map((entry) => `${entry.role}: ${entry.content}`).join("\n")
    : "Sin historial reciente.";

  return `
userId: ${input.userId}
summary_acumulado: ${input.summary ?? "Sin resumen previo."}
estado_lead_actual:
${input.currentLead ? `nombre=${input.currentLead.name ?? "pendiente"}, telefono=${input.currentLead.phone ?? "pendiente"}, presupuesto=${input.currentLead.budget ?? "pendiente"}, producto=${input.currentLead.productType ?? "pendiente"}, status=${input.currentLead.leadStatus}, score=${input.currentLead.leadScore}` : "Sin lead persistido."}

historial_reciente:
${recentHistory}

mensaje_actual:
${input.message}

Reglas importantes para esta respuesta:
- No pidas otra vez datos ya capturados en estado_lead_actual.
- Si falta un dato, pide solo uno.
- Si el usuario confirma "si", "claro" o similar, avanza con el siguiente dato faltante; no reinicies el flujo.
- No pidas correo, direccion, residencia, ano, tasa o plazo como siguiente paso de calificacion base.
- Solo llama estimateMonthlyPayment si tienes amount, months y rate validos, con months > 0.
Analiza la conversacion y devuelve solo el JSON.
`.trim();
}
