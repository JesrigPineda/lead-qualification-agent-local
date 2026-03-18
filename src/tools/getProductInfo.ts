import { z } from "zod";

const catalog = {
  auto_nuevo: {
    nombre: "Credito Auto Nuevo",
    rangoMonto: "$200,000 a $900,000 MXN",
    plazoSugerido: "24 a 60 meses",
    tasaReferencial: "12.9% anual",
    descripcionCorta: "Financiamiento para autos nuevos con plazos flexibles."
  },
  auto_usado: {
    nombre: "Credito Auto Usado",
    rangoMonto: "$100,000 a $600,000 MXN",
    plazoSugerido: "12 a 48 meses",
    tasaReferencial: "15.5% anual",
    descripcionCorta: "Opcion para seminuevos con validacion basica de unidad."
  },
  refinanciamiento: {
    nombre: "Refinanciamiento de Auto",
    rangoMonto: "$80,000 a $500,000 MXN",
    plazoSugerido: "12 a 36 meses",
    tasaReferencial: "14.2% anual",
    descripcionCorta: "Mejora flujo mensual consolidando o refinanciando credito existente."
  }
} as const;

export const productTypeSchema = z.enum(["auto_nuevo", "auto_usado", "refinanciamiento"]);

export function getProductInfo(productType: string) {
  const parsedType = productTypeSchema.parse(productType);
  return catalog[parsedType];
}

export type ProductCatalog = typeof catalog;
