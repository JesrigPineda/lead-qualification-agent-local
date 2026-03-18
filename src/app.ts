import Fastify from "fastify";
import { DatabaseSync } from "node:sqlite";
import { config, AppConfig } from "./config.js";
import { logger } from "./utils/logger.js";
import { createDatabase } from "./storage/db.js";
import { ConversationRepository } from "./storage/repositories/conversationRepository.js";
import { MessageRepository } from "./storage/repositories/messageRepository.js";
import { LeadRepository } from "./storage/repositories/leadRepository.js";
import { HandoffRepository } from "./storage/repositories/handoffRepository.js";
import { SummaryRepository } from "./storage/repositories/summaryRepository.js";
import { OllamaProvider } from "./llm/ollamaProvider.js";
import { LeadQualificationAgent } from "./agents/leadQualificationAgent.js";
import { registerChatRoute } from "./api/routes/chat.js";
import { registerConversationRoute } from "./api/routes/conversation.js";
import { registerHealthRoute } from "./api/routes/health.js";
import { checkModelHealth } from "./llm/modelHealth.js";
import { LLMProvider } from "./llm/LLMProvider.js";
import { conversationDetailSchema } from "./domain/conversation.js";

declare module "fastify" {
  interface FastifyInstance {
    agent: LeadQualificationAgent;
    services: {
      getConversationDetail(userId: string): ReturnType<typeof conversationDetailSchema.parse>;
      getHealth(): Promise<{
        status: string;
        model: string;
        ollamaConnected: boolean;
        modelAvailable: boolean;
      }>;
    };
  }
}

export type AppDependencies = {
  db?: DatabaseSync;
  provider?: LLMProvider;
  appConfig?: AppConfig;
};

export function buildApp(dependencies: AppDependencies = {}) {
  const appConfig = dependencies.appConfig ?? config;
  const db = dependencies.db ?? createDatabase(appConfig.DATABASE_PATH);
  const conversationRepository = new ConversationRepository(db);
  const messageRepository = new MessageRepository(db);
  const leadRepository = new LeadRepository(db);
  const handoffRepository = new HandoffRepository(db);
  const summaryRepository = new SummaryRepository(db);
  const provider = dependencies.provider ?? new OllamaProvider(appConfig);

  const agent = new LeadQualificationAgent(
    provider,
    conversationRepository,
    messageRepository,
    leadRepository,
    handoffRepository,
    summaryRepository,
    appConfig.MAX_HISTORY_MESSAGES
  );

  const app = Fastify({
    loggerInstance: logger
  });

  app.decorate("agent", agent);
  app.decorate("services", {
    getConversationDetail(userId: string) {
      const messages = messageRepository.listByUserId(userId);
      const summary = summaryRepository.getByUserId(userId)?.summary ?? null;
      const lead = leadRepository.getByUserId(userId);
      const handoffs = handoffRepository.listByUserId(userId);
      return conversationDetailSchema.parse({
        userId,
        messages,
        summary,
        leadData: lead,
        leadScore: lead?.leadScore ?? null,
        leadStatus: lead?.leadStatus ?? null,
        handoffs
      });
    },
    async getHealth() {
      const health = await checkModelHealth(appConfig);
      return {
        status: health.status,
        model: appConfig.OLLAMA_MODEL,
        ollamaConnected: health.connected,
        modelAvailable: health.modelAvailable
      };
    }
  });

  app.register(registerHealthRoute);
  app.register(registerChatRoute);
  app.register(registerConversationRoute);

  return { app, db };
}
