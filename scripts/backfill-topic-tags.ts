// Backfills missing topic tags for existing articles in publications and analyses based on keyword/pattern matching.
// Rule definitions live in `industry/topic-backfill.ts` (`@888news/industry/topic-backfill`).
// Worker startup also runs this idempotent backfill automatically in the background; this CLI supports manual runs and `--dry-run`.
//
// Usage:
//   node --env-file=.env scripts/backfill-topic-tags.ts [--dry-run]
import { closeDb } from "@888news/backend/db";
import { backfillTopicTags } from "@888news/backend/publication/topic-backfill";
import { seedTopics, topicPageCounts } from "@888news/backend/publication/topics";
import { TOPIC_BACKFILL_RULES } from "@888news/industry/topic-backfill";

async function main() {
  const isDryRun = process.argv.includes("--dry-run");
  console.log(`Starting topic tags backfill (${isDryRun ? "DRY RUN MODE" : "EXECUTE MODE"})...\n`);

  const result = await backfillTopicTags({
    dryRun: isDryRun,
    log: (msg) => console.log(msg),
  });

  console.log("Backfill finished:");
  console.log(`  Total publications updated: ${result.totalPubsUpdated}`);
  console.log(`  Total analyses updated: ${result.totalAnalysesUpdated}\n`);

  if (!isDryRun) {
    console.log("Refreshing topics and counts cache...");
    await seedTopics();
    const counts = await topicPageCounts();
    const countMap = new Map(counts.map((c) => [c.slug, c.total]));
    console.log("Updated counts for target topics:");
    for (const rule of TOPIC_BACKFILL_RULES) {
      console.log(`  ${rule.tag} (${rule.slug}): ${countMap.get(rule.slug) ?? 0} articles`);
    }
  }

  await closeDb();
}

main().catch(async (err) => {
  console.error("Backfill failed:", err);
  await closeDb().catch(() => {});
  process.exit(1);
});
