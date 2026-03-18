import OpenAI from "openai";
import { AppConfig } from "../config.js";
import { StructuredOutput, structuredOutputSchema } from "../domain/structuredOutput.js";
import { LLMProvider, StructuredResponseInput } from "./LLMProvider.js";

function extractJson(content: string): string {
  const fencedMatch = content.match(/```json\s*([\s\S]*?)```/i) ?? content.match(/```\s*([\s\S]*?)```/i);
  if (fencedMatch) {
    return fencedMatch[1].trim();
  }

  const firstBrace = content.indexOf("{");
  const lastBrace = content.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return content.slice(firstBrace, lastBrace + 1);
  }

  return content.trim();
}

export class OllamaProvider implements LLMProvider {
  private readonly client: OpenAI;

  constructor(private readonly appConfig: AppConfig) {
    this.client = new OpenAI({
      apiKey: "ollama-local",
      baseURL: appConfig.OLLAMA_BASE_URL
    });
  }

  async generateStructuredResponse(input: StructuredResponseInput): Promise<StructuredOutput> {
    try {
      return await this.callModel(this.appConfig.OLLAMA_MODEL, input);
    } catch (primaryError) {
      if (this.appConfig.OLLAMA_FALLBACK_MODEL === this.appConfig.OLLAMA_MODEL) {
        throw primaryError;
      }

      return this.callModel(this.appConfig.OLLAMA_FALLBACK_MODEL, input);
    }
  }

  private async callModel(model: string, input: StructuredResponseInput): Promise<StructuredOutput> {
    const completion = await this.client.chat.completions.create({
      model,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: input.systemPrompt },
        { role: "user", content: input.userPrompt }
      ]
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      throw new Error(`Model ${model} returned an empty response.`);
    }

    const parsedJson = extractJson(content);

    let parsed: unknown;
    try {
      parsed = JSON.parse(parsedJson);
    } catch (error) {
      throw new Error(`Invalid JSON returned by model ${model}: ${(error as Error).message}`);
    }

    return structuredOutputSchema.parse(parsed);
  }
}
