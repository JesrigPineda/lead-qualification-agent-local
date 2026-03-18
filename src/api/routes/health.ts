import { FastifyInstance } from "fastify";

export async function registerHealthRoute(app: FastifyInstance): Promise<void> {
  app.get("/health", async (_request, reply) => {
    const health = await app.services.getHealth();
    return reply.send(health);
  });
}
