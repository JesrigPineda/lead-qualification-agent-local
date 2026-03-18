import { MessageRecord } from "../domain/message.js";
import { SummaryRepository } from "../storage/repositories/summaryRepository.js";
import { MessageRepository } from "../storage/repositories/messageRepository.js";
import { LeadRepository } from "../storage/repositories/leadRepository.js";
import { summarizeConversation } from "./conversationSummarizer.js";

export class ConversationMemory {
  constructor(
    private readonly messageRepository: MessageRepository,
    private readonly summaryRepository: SummaryRepository,
    private readonly leadRepository: LeadRepository,
    private readonly maxHistoryMessages: number
  ) {}

  getRecentContext(userId: string): { recentMessages: MessageRecord[]; summary: string | null } {
    const recentMessages = this.messageRepository.listRecentByUserId(userId, this.maxHistoryMessages);
    const summaryRecord = this.summaryRepository.getByUserId(userId);
    return {
      recentMessages,
      summary: summaryRecord?.summary ?? null
    };
  }

  refreshSummary(userId: string): string {
    const previousSummary = this.summaryRepository.getByUserId(userId)?.summary ?? null;
    const messages = this.messageRepository.listByUserId(userId);
    const lead = this.leadRepository.getByUserId(userId);
    const summary = summarizeConversation({ previousSummary, messages, lead });
    this.summaryRepository.upsert(userId, summary);
    return summary;
  }
}
