import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { buildApp } from "../app.js";

function getUserIdFromArgs(): string {
  const args = process.argv.slice(2);
  const userIdFlagIndex = args.findIndex((value) => value === "--userId");
  if (userIdFlagIndex >= 0 && args[userIdFlagIndex + 1]) {
    return args[userIdFlagIndex + 1];
  }
  return "test-user";
}

async function main() {
  const userId = getUserIdFromArgs();
  const { app, db } = buildApp();
  const rl = readline.createInterface({ input, output });

  output.write(`CLI chat started for ${userId}. Type "exit" to quit.\n`);

  try {
    while (true) {
      const message = await rl.question("You: ");
      if (message.trim().toLowerCase() === "exit") {
        break;
      }

      const result = await app.agent.chat(userId, message);
      output.write(`Agent: ${result.reply}\n`);
    }
  } finally {
    rl.close();
    await app.close();
    db.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
