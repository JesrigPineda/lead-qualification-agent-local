import { FastifyInstance } from "fastify";
import { chatRequestSchema } from "../schemas/chat.schema.js";

export async function registerChatRoute(app: FastifyInstance): Promise<void> {
  app.post("/chat", async (request, reply) => {
    const body = chatRequestSchema.parse(request.body);
    const result = await app.agent.chat(body.userId, body.message);
    return reply.send(result);
  });
}
