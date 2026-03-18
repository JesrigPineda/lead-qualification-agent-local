import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const configSchema = z.object({
  OLLAMA_BASE_URL: z.string().url(),
  OLLAMA_MODEL: z.string().min(1),
  OLLAMA_FALLBACK_MODEL: z.string().min(1),
  APP_PORT: z.coerce.number().int().positive().default(3000),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  MAX_HISTORY_MESSAGES: z.coerce.number().int().min(1).max(50).default(10),
  DATABASE_PATH: z.string().default("data/lead-qualification.sqlite")
});

export type AppConfig = z.infer<typeof configSchema>;

export const config: AppConfig = configSchema.parse({
  OLLAMA_BASE_URL: process.env.OLLAMA_BASE_URL ?? "http://localhost:11434/v1",
  OLLAMA_MODEL: process.env.OLLAMA_MODEL ?? "gemma3:4b",
  OLLAMA_FALLBACK_MODEL: process.env.OLLAMA_FALLBACK_MODEL ?? "phi4-mini:3.8b",
  APP_PORT: process.env.APP_PORT ?? "3000",
  LOG_LEVEL: process.env.LOG_LEVEL ?? "info",
  MAX_HISTORY_MESSAGES: process.env.MAX_HISTORY_MESSAGES ?? "10",
  DATABASE_PATH: process.env.DATABASE_PATH ?? "data/lead-qualification.sqlite"
});
