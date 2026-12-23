import { assertProductionSecrets, config } from "@888news/backend/config";
import { closeDb } from "@888news/backend/db";
import { seedTopics } from "@888news/backend/publication/topics";
import { startHeartbeat } from "@888news/backend/operations/heartbeat";
import { startWorkerWatchdog } from "@888news/backend/operations/watch";
import { buildApp } from "./app.ts";

assertProductionSecrets([
  ["auth", "SESSION_SECRET"],
  ["auth", "IMG_PROXY_SIGN_SECRET"],
]);
// Somebody must be able to sign in to the admin.
if (config.environmentName === "production" && !(config.adminPassword && config.adminPassword.length >= 12) && !process.env.FEISHU_LOGIN_APP_ID) {
  throw new Error("Refusing to start in production: set ADMIN_PASSWORD (at least 12 characters) or configure Feishu sign-in");
}

await seedTopics().catch((err) => console.error("[Startup] seedTopics failed:", err));

const app = await buildApp();
await app.listen({ port: config.apiPort, host: process.env.API_HOST || "127.0.0.1" });
const heartbeat = startHeartbeat(`api:${config.apiPort}`);
const watchdog = startWorkerWatchdog();

let stopping = false;
const shutdown = async () => {
  if (stopping) return;
  stopping = true;
  clearInterval(heartbeat);
  clearInterval(watchdog);
  await app.close();

  await closeDb();
  process.exit(0);
};
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
