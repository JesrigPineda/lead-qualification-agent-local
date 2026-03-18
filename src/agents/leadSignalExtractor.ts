import { LeadData } from "../domain/lead.js";

export type ConversationSignals = {
  inferredLeadData: LeadData;
};

const disallowedNamePhrases = [
  "auto usado",
  "auto nuevo",
  "credito automotriz",
  "credito usado",
  "credito nuevo",
  "refinanciamiento",
  "seminuevo",
  "hola",
  "buenos dias",
  "buenas tardes",
  "buenas noches"
];

function extractPhone(message: string): string | undefined {
  const digits = message.replace(/\D/g, "");
  if (digits.length >= 10 && digits.length <= 13) {
    return digits.slice(-10);
  }
  return undefined;
}

function extractBudget(message: string): number | undefined {
  const normalized = message.toLowerCase().replace(/,/g, "");
  const milMatch = normalized.match(/(\d+(?:\.\d+)?)\s*mil\b/);
  if (milMatch) {
    return Math.round(Number(milMatch[1]) * 1000);
  }

  const plainMatch = normalized.match(/\b(\d{4,7})\b/);
  if (plainMatch) {
    const amount = Number(plainMatch[1]);
    if (amount >= 10000) {
      return amount;
    }
  }

  return undefined;
}

function extractProductType(message: string): string | undefined {
  const normalized = message.toLowerCase();
  if (normalized.includes("usado") || normalized.includes("seminuevo")) {
    return "auto_usado";
  }
  if (normalized.includes("nuevo")) {
    return "auto_nuevo";
  }
  if (normalized.includes("refinanc")) {
    return "refinanciamiento";
  }
  return undefined;
}

function extractName(message: string): string | undefined {
  const trimmed = message.trim();
  if (!trimmed) {
    return undefined;
  }

  const withoutEmail = trimmed.replace(/\S+@\S+\.\S+/g, " ");
  const match = withoutEmail.match(/([A-Za-zÁÉÍÓÚáéíóúÑñ]+(?:\s+[A-Za-zÁÉÍÓÚáéíóúÑñ]+){1,3})/);
  if (!match) {
    return undefined;
  }

  const candidate = match[1].trim();
  const normalizedCandidate = candidate
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  if (disallowedNamePhrases.includes(normalizedCandidate)) {
    return undefined;
  }

  const words = candidate.split(/\s+/).filter(Boolean);
  if (words.length >= 2 && words.length <= 5) {
    return candidate;
  }

  return undefined;
}

export function extractConversationSignals(message: string): ConversationSignals {
  return {
    inferredLeadData: {
      phone: extractPhone(message),
      budget: extractBudget(message),
      productType: extractProductType(message),
      name: extractName(message)
    }
  };
}
