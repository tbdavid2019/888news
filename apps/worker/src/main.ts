// Worker process: queues and schedules for collection, processing, events, reports, monitors and ops.
import { assertProductionSecrets } from "@888news/backend/config";
import { FEATURES } from "@888news/industry/features";
import { closeDb, sql } from "@888news/backend/db";
import { getBoss, stopBoss } from "@888news/backend/jobs/queue";
import { registerContentJobs } from "@888news/backend/jobs/content";
import { registerSourceJobs } from "@888news/backend/jobs/sources";
import { registerEventJobs } from "@888news/backend/jobs/events";
import { registerNotifyJobs } from "@888news/backend/jobs/notify";
import { registerPublicationJobs } from "@888news/backend/jobs/publication";
import { importOfficialPrices, syncLeaderboardCatalog } from "@888news/backend/leaderboard/prices";
import { registerSchedules } from "./schedules.ts";
import { ensureContentTargets } from "@888news/backend/notify/deliver";
import { backfillTopicTags } from "@888news/backend/publication/topic-backfill";
import { startAskBridge } from "./ask.ts";
import { startHeartbeat } from "@888news/backend/operations/heartbeat";

assertProductionSecrets([["auth", "IMG_PROXY_SIGN_SECRET"]]);

await ensureContentTargets();
const boss = await getBoss();
await registerContentJobs(boss);
if (process.env.COLLECT_ENABLED !== "false") await registerSourceJobs(boss);
await registerEventJobs(boss);
await registerNotifyJobs(boss);
await registerPublicationJobs(boss);
await registerSchedules(boss);
// A new site has no leaderboard until the first scheduled round: compute one now.
// When a published run already exists and ranked models still lack prices or normalized names, backfill once on startup.
if (FEATURES.leaderboard) {
  const [published] = await sql<{ id: string }[]>`SELECT id FROM lb_runs WHERE status = 'published' ORDER BY generated_at DESC, created_at DESC LIMIT 1`;
  if (!published) {
    await boss.send("cron.leaderboard.round", {}, { singletonKey: "first-round" });
  } else if (process.env.COLLECT_ENABLED !== "false") {
    const [pending] = await sql`
      SELECT 1 FROM lb_rankings r
      JOIN lb_models m ON m.id = r.model_id
      LEFT JOIN lb_prices p ON p.model_id = m.id AND p.kind = 'official'
      WHERE r.run_id = ${published.id}
        AND (p.model_id IS NULL OR m.provider IS NULL OR m.provider = '其他')
      LIMIT 1`;
    if (pending) {
      void importOfficialPrices()
        .then(() => syncLeaderboardCatalog())
        .then((res) => console.log(JSON.stringify({ level: "info", msg: "leaderboard catalog backfilled", ...res })))
        .catch((err: Error) => console.warn(JSON.stringify({ level: "warn", msg: "leaderboard catalog backfill failed", error: err.message })));
    }
  }
}
const askBridge = startAskBridge();
const heartbeat = startHeartbeat("worker");
console.log(JSON.stringify({ level: "info", msg: "worker started", pid: process.pid }));

let stopping = false;
void backfillTopicTags({ shouldStop: () => stopping })
  .then((res) => {
    if (res.totalPubsUpdated > 0 || res.totalAnalysesUpdated > 0) {
      console.log(JSON.stringify({
        level: "info",
        msg: "topic tags backfilled",
        totalPubsUpdated: res.totalPubsUpdated,
        totalAnalysesUpdated: res.totalAnalysesUpdated,
        stopped: res.stopped,
      }));
    }
  })
  .catch((err: Error) => console.warn(JSON.stringify({ level: "warn", msg: "topic tags backfill failed", error: err.message })));
const shutdown = async () => {
  if (stopping) return;
  stopping = true;
  console.log(JSON.stringify({ level: "info", msg: "worker stopping" }));
  clearInterval(heartbeat);
  await Promise.race([
    new Promise<void>((resolve) => {
      askBridge.close(() => resolve());
      if (typeof askBridge.closeIdleConnections === "function") askBridge.closeIdleConnections();
    }),
    new Promise<void>((resolve) => {
      const t = setTimeout(() => {
        if (typeof askBridge.closeAllConnections === "function") askBridge.closeAllConnections();
        resolve();
      }, 5_000);
      t.unref();
    }),
  ]);
  await stopBoss();
  await closeDb();
  process.exit(0);
};
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
