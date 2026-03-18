import { StructuredOutput } from "../domain/structuredOutput.js";
import { ToolExecutionResult } from "../tools/index.js";

function formatToolResult(result: ToolExecutionResult): string | null {
  if (!result) {
    return null;
  }

  if (!result.ok) {
    switch (result.toolName) {
      case "estimateMonthlyPayment":
        return "Para calcular una mensualidad necesito monto, plazo en meses y tasa referencial validos.";
      case "getProductInfo":
        return "Necesito confirmar si buscas auto_nuevo, auto_usado o refinanciamiento.";
      default:
        return "No pude ejecutar la accion solicitada con los datos actuales.";
    }
  }

  switch (result.toolName) {
    case "getProductInfo":
      return `Producto: ${result.result.nombre}. Monto: ${result.result.rangoMonto}. Plazo: ${result.result.plazoSugerido}. Tasa referencial: ${result.result.tasaReferencial}. ${result.result.descripcionCorta}`;
    case "estimateMonthlyPayment":
      return `Mensualidad aproximada: $${result.result.payment} MXN. Total estimado: $${result.result.totalPayment} MXN.`;
    case "createLeadRecord":
      return "Registro del lead actualizado.";
    case "handoffToHuman":
      return "Se registro la solicitud de seguimiento humano.";
    default:
      return null;
  }
}

export function composeAssistantReply(structuredOutput: StructuredOutput, toolResult: ToolExecutionResult): string {
  const toolText = formatToolResult(toolResult);
  if (!toolText) {
    return structuredOutput.reply;
  }

  if (structuredOutput.toolName === "createLeadRecord") {
    return structuredOutput.reply;
  }

  return `${structuredOutput.reply}\n\n${toolText}`;
}
