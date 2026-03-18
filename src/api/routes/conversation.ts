import { FastifyInstance } from "fastify";

export async function registerConversationRoute(app: FastifyInstance): Promise<void> {
  app.get("/conversation/:userId", async (request, reply) => {
    const params = request.params as { userId: string };
    const detail = app.services.getConversationDetail(params.userId);
    return reply.send(detail);
  });
}
