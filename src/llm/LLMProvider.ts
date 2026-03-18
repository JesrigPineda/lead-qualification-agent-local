import { StructuredOutput } from "../domain/structuredOutput.js";

export type StructuredResponseInput = {
  systemPrompt: string;
  userPrompt: string;
};

export interface LLMProvider {
  generateStructuredResponse(input: StructuredResponseInput): Promise<StructuredOutput>;
}
