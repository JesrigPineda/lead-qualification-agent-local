import { buildApp } from "./app.js";
import { config } from "./config.js";

const { app } = buildApp();

const start = async () => {
  await app.listen({
    port: config.APP_PORT,
    host: "0.0.0.0"
  });
};

start().catch((error) => {
  app.log.error(error);
  process.exit(1);
});
