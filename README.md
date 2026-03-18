# lead-qualification-agent-local

## 1. Project name

`lead-qualification-agent-local`

## 2. Description

This project is a local-first lead qualification agent designed to run on a laptop or mid-range PC using Ollama. It exposes both an HTTP API and a CLI chat mode, stores all interactions in SQLite, keeps compact conversation memory, and produces stable structured JSON that can trigger internal tools.

## 3. What this project demonstrates

- A practical local AI agent architecture without heavyweight frameworks
- Structured lead qualification with Zod validation
- Fastify API + CLI sharing the same business logic
- SQLite-based traceability for messages, lead state, summaries, and handoffs
- A provider abstraction that can later be swapped from Ollama to OpenAI

## 4. Why a small local model was chosen

The default model is `gemma3:4b` because it provides a better balance between conversational stability and local performance for this workflow. `phi4-mini:3.8b` remains a valid lower-latency fallback for constrained hardware or experimentation.

## 5. Architecture

The code is split by responsibility:

- `src/api`: Fastify routes and request schemas
- `src/agents`: Orchestration, prompt building, response interpretation
- `src/llm`: Model provider abstraction and Ollama implementation
- `src/memory`: Compact memory retrieval and summary generation
- `src/tools`: Internal tools for product info, payment estimates, lead persistence, and handoff
- `src/storage`: SQLite database, migrations, and repositories
- `src/domain`: Zod schemas and shared domain types
- `src/cli`: Terminal chat mode
- `src/utils`: Logging and time helpers
- `src/tests`: Vitest coverage for core paths

## 6. Stack

- Node.js
- TypeScript
- Fastify
- Zod
- SQLite via `better-sqlite3`
- pino
- dotenv
- vitest
- OpenAI-compatible client pointed at Ollama local

## 7. Prerequisites

- Node.js 20+
- npm
- Ollama installed locally
- At least one pulled local model:
  - `gemma3:4b`
  - optionally `phi4-mini:3.8b`

## 8. How to install Ollama

Follow the official Ollama installation instructions for your operating system:

- Windows: download the installer from the Ollama website
- macOS: install the app package
- Linux: use the official install script or package instructions

After installation, verify it:

```bash
ollama --version
```

## 9. How to pull `phi4-mini:3.8b`

```bash
ollama pull phi4-mini:3.8b
```

## 10. Optional fallback model `gemma3:4b`

```bash
ollama pull gemma3:4b
```

Recommended default:

```bash
ollama pull gemma3:4b
```

If the primary model fails, the provider can retry with the fallback model configured in `.env`.

## 11. `.env` setup

Create a local `.env` from `.env.example`:

```env
OLLAMA_BASE_URL=http://localhost:11434/v1
OLLAMA_MODEL=gemma3:4b
OLLAMA_FALLBACK_MODEL=phi4-mini:3.8b
APP_PORT=3000
LOG_LEVEL=info
MAX_HISTORY_MESSAGES=10
```

Optional:

```env
DATABASE_PATH=data/lead-qualification.sqlite
```

## 12. Development run

Install dependencies:

```bash
npm install
```

Start the API in development mode:

```bash
npm run dev
```

The service listens on `http://localhost:3000` by default.

## 13. API usage

Available endpoints:

- `POST /chat`
- `GET /conversation/:userId`
- `GET /health`

The main endpoint accepts a user ID and the new incoming message. The agent loads compact memory, asks the model for strict JSON, optionally executes an internal tool, updates lead state, persists everything, refreshes the summary, and returns the assistant response.

## 14. `curl` examples

Health:

```bash
curl http://localhost:3000/health
```

Chat:

```bash
curl -X POST http://localhost:3000/chat ^
  -H "Content-Type: application/json" ^
  -d "{\"userId\":\"abc123\",\"message\":\"Hola, quiero informacion sobre un credito para auto\"}"
```

Conversation detail:

```bash
curl http://localhost:3000/conversation/abc123
```

## 15. CLI usage

Run the shared agent from the terminal:

```bash
npm run chat -- --userId test-user
```

Type messages directly in the console. Use `exit` to close the session.

## 16. Available scripts

- `npm run dev`: start Fastify with `tsx watch`
- `npm run build`: compile TypeScript to `dist/`
- `npm run start`: run the compiled server
- `npm run test`: execute Vitest
- `npm run chat -- --userId test-user`: run the CLI chat

## 17. Project structure

```text
lead-qualification-agent-local/
  README.md
  package.json
  tsconfig.json
  .env.example
  .gitignore
  vitest.config.ts
  src/
    server.ts
    app.ts
    config.ts
    api/
      routes/
        chat.ts
        conversation.ts
        health.ts
      schemas/
        chat.schema.ts
    agents/
      leadQualificationAgent.ts
      promptBuilder.ts
      responseInterpreter.ts
    llm/
      LLMProvider.ts
      ollamaProvider.ts
      modelHealth.ts
    memory/
      conversationMemory.ts
      conversationSummarizer.ts
    tools/
      index.ts
      getProductInfo.ts
      estimateMonthlyPayment.ts
      createLeadRecord.ts
      handoffToHuman.ts
    storage/
      db.ts
      migrations.ts
      repositories/
        conversationRepository.ts
        messageRepository.ts
        leadRepository.ts
        handoffRepository.ts
        summaryRepository.ts
    domain/
      lead.ts
      message.ts
      conversation.ts
      structuredOutput.ts
      summary.ts
    cli/
      chat.ts
    utils/
      logger.ts
      time.ts
    tests/
      estimateMonthlyPayment.test.ts
      structuredOutput.test.ts
      conversationRepository.test.ts
      chatRoute.test.ts
      summarizer.test.ts
```

## 18. Example conversation flows

### Information request

User:
`Hola, quiero informacion sobre un credito para auto usado`

Expected behavior:

- Detect intent as `info`
- Extract `productType=auto_usado`
- Optionally call `getProductInfo`
- Ask only for the next key qualifier, such as budget

### Monthly payment objection/request

User:
`Quiero saber mensualidad para 250000 a 48 meses`

Expected behavior:

- Detect intent as `quote` or `objection` depending on phrasing
- Call `estimateMonthlyPayment`
- Return a brief estimate
- Ask for one next detail, such as product type or contact information

### Human escalation

User:
`No tengo tiempo, mejor que me marque alguien porque no entiendo`

Expected behavior:

- Detect frustration / handoff need
- Set `leadStatus=handoff_required`
- Register `handoffToHuman`

## 19. Testing

Run:

```bash
npm run test
```

Included tests cover:

- Structured output validation
- `estimateMonthlyPayment`
- Conversation repository persistence
- `/chat` route with a mocked LLM provider
- Conversation summarization

## 20. Future improvements

- Add stronger prompt tuning for local model robustness
- Introduce retry/backoff policies around model calls
- Add stricter schema-aware JSON repair for weak model outputs
- Add domain-specific qualification rules by product type
- Add richer lead scoring heuristics beyond model output
- Add integration tests against a running Ollama instance

## 21. How to swap Ollama for OpenAI later

The project already isolates the model dependency behind `LLMProvider` in [src/llm/LLMProvider.ts](/c:/Users/jeson/Downloads/Proyectos/lead-qualification-agent-local/src/llm/LLMProvider.ts). To migrate:

1. Add a new provider implementation, for example `OpenAIProvider`.
2. Point it to the OpenAI API instead of the local Ollama `baseURL`.
3. Keep the `generateStructuredResponse` contract unchanged.
4. Inject the new provider in [src/app.ts](/c:/Users/jeson/Downloads/Proyectos/lead-qualification-agent-local/src/app.ts).

Because the agent, memory, repositories, tools, API routes, and CLI depend only on `LLMProvider`, the rest of the system does not need architectural changes.
