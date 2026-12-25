---
name: weekly-topic-audit
description: Weekly proactive audit and maintenance of 888news topics, hot terms, entity aliases, and taxonomy. Fetches live site topic stats and hot stories, adds rising high-volume topics, updates renamed flagship models/products, prunes chronically sparse or faded topics, syncs all four taxonomy/prompt/backfill files, runs verification, and commits/pushes changes.
---

# Weekly Topic & Hot-Term Maintenance (`888news`)

Use this runbook for recurring weekly topic audits (e.g. via Antigravity Automations) or manual topic health reviews.

## 1. Collect Live Data

Fetch current production topic health and recent hot trends (read-only HTTP GET):

```bash
curl -fsSL "https://news2.david888.com/api/site/topics" -o /tmp/topics.json
curl -fsSL "https://news2.david888.com/api/site/hot" -o /tmp/hot.json
```

Analyze `/tmp/topics.json` and `/tmp/hot.json`:
- List all topics with `total < 5` or `recent === 0` (30-day activity).
- List top active topics (`recent` descending) and inspect recent hot story titles/entities.
- For promising candidate keywords or companies appearing repeatedly in `/api/site/hot` or current AI/tech news (verify via web search if needed), check live article volume:
  ```bash
  curl -fsSL "https://news2.david888.com/api/site/pool?q=<keyword>&page=1" | jq '{total, sample: [.items[:3][].title]}'
  ```

## 2. Evaluate Topic Changes

Apply clear, disciplined thresholds (do not churn unnecessarily if everything is healthy):

1. **Add new topics** when a company, chip/infra player, model family, or technical term has high sustained volume (e.g. `>= 80` articles in `/api/site/pool` or strong multi-week momentum in `/api/site/hot`) and is not yet covered by an existing topic.
2. **Rename or refresh existing topics** when a major lab renames its flagship model/product line (e.g. Meta Llama → Meta Muse) or when a field's core vocabulary shifts noticeably.
3. **Prune or merge sparse/faded topics** when a topic has been chronically empty or inactive (e.g. `total < 5` AND `recent === 0` for multiple weeks, AND not newly added within the last 14 days — check `git log -n 5 -p industry/topics.json` before deleting a newly added topic!).
   - When removing a slug from `industry/topics.json`, remove all references to that slug from every other topic's `related` array.
   - `seedTopics()` in `packages/backend/src/publication/topics.ts` automatically deletes removed slugs from the `topics` table on the next deploy.

If no topics need adding, updating, or pruning this week, **do not make any empty commits** — simply output a concise weekly health summary report and stop.

## 3. Four-File Synchronized Update

Whenever you add, rename, merge, or remove a topic or hot term, keep all four files in sync:

1. `industry/topics.json` — topic `slug`, `name` (Traditional Chinese, Taiwan terminology), `group` (`company` | `field` | `genre`), `entityId` (if company), `tags`, `definition` (zh-TW), and valid `related` slugs.
2. `industry/taxonomy.ts` — `ENTITIES`, `IDENTITY_LEXICON` (include zh-TW & zh-CN aliases + new flagship model names), `TOPIC_TAGS`, `TAG_SYNONYMS`, `PUBLISHER_DOMAINS`.
3. `industry/prompts/content-understanding.md` — ensure the tagging prompt reflects any newly added `TOPIC_TAGS` or renamed flagship models.
4. `industry/topic-backfill.ts` — add matching rules so historical articles are automatically backfilled on worker startup (and via `scripts/backfill-topic-tags.ts` for manual/dry-run execution).

## 4. Validate, Document, and Ship

Run all integrity checks before committing:

```bash
# 1. Verify topics.json integrity (unique slugs, valid related links, tags/entities exist in taxonomy.ts)
node --experimental-strip-types -e '
import fs from "node:fs";
import { ENTITIES, TOPIC_TAGS } from "./industry/taxonomy.ts";
const { topics } = JSON.parse(fs.readFileSync("industry/topics.json", "utf8"));
const slugs = new Set();
const entityIds = new Set(ENTITIES.map(e => e.id));
const validTags = new Set(TOPIC_TAGS);
for (const t of topics) {
  if (slugs.has(t.slug)) throw new Error("Duplicate slug: " + t.slug);
  slugs.add(t.slug);
  if (t.entityId && !entityIds.has(t.entityId)) throw new Error("Unknown entityId: " + t.entityId);
  for (const tag of t.tags) {
    if (!tag.startsWith("entity:") && !validTags.has(tag)) throw new Error("Unknown tag: " + tag);
  }
}
for (const t of topics) {
  for (const rel of t.related ?? []) {
    if (!slugs.has(rel)) throw new Error(`Broken related slug ${rel} in ${t.slug}`);
  }
}
console.log("Topics OK:", topics.length);
'

# 2. Typecheck, web build, and unit tests
npm run typecheck
npm run build -w @888news/web
node --experimental-strip-types --test apps/web/tests/*.test.ts tests/podcast-relevance.test.ts tests/related-items.test.ts
```

Then:
1. Prepend a concise Traditional Chinese entry to `CHANGELOG.md` summarizing added, refreshed, or pruned topics.
2. `git add` the changed files, `git commit -m "chore(topics): weekly topic and hot-term audit"`, and `git push origin main`.
3. Report a short summary in Traditional Chinese (added / refreshed / pruned topics; worker startup automatically executes `backfillTopicTags()` after deploy).
