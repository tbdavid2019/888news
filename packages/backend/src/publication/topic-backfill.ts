import { TOPIC_BACKFILL_RULES, type TopicBackfillRule } from "@888news/industry/topic-backfill";
import { sql } from "../db.ts";

export interface BackfillCandidate {
  article_id: string;
  title: string;
}

export interface TopicBackfillStore {
  findCandidates(rule: TopicBackfillRule): Promise<BackfillCandidate[]>;
  tagPublications(articleIds: string[], tag: string): Promise<number>;
  tagAnalyses(articleIds: string[], tag: string): Promise<number>;
}

const defaultStore: TopicBackfillStore = {
  async findCandidates(rule) {
    return sql<BackfillCandidate[]>`
      SELECT article_id, title
      FROM publications
      WHERE search_text ~* ${rule.regex}
        AND (tags IS NULL OR NOT (${rule.tag} = ANY(tags)))
    `;
  },
  async tagPublications(articleIds, tag) {
    const rows = await sql<{ article_id: string }[]>`
      UPDATE publications
      SET tags = array_append(COALESCE(tags, ARRAY[]::text[]), ${tag}),
          updated_at = now()
      WHERE article_id = ANY(${articleIds})
        AND (tags IS NULL OR NOT (${tag} = ANY(tags)))
      RETURNING article_id
    `;
    return rows.length;
  },
  async tagAnalyses(articleIds, tag) {
    const rows = await sql<{ id: string }[]>`
      UPDATE analyses
      SET tags = array_append(COALESCE(tags, ARRAY[]::text[]), ${tag})
      WHERE article_id = ANY(${articleIds})
        AND (tags IS NULL OR NOT (${tag} = ANY(tags)))
      RETURNING id
    `;
    return rows.length;
  },
};

export interface BackfillTopicTagsOptions {
  dryRun?: boolean;
  rules?: readonly TopicBackfillRule[];
  shouldStop?: () => boolean;
  log?: (message: string) => void;
  store?: TopicBackfillStore;
}

export interface TopicBackfillRuleResult {
  tag: string;
  slug: string;
  candidates: number;
  pubsUpdated: number;
  analysesUpdated: number;
}

export interface BackfillTopicTagsResult {
  totalPubsUpdated: number;
  totalAnalysesUpdated: number;
  stopped: boolean;
  rulesProcessed: number;
  byRule: TopicBackfillRuleResult[];
}

/**
 * Idempotently appends missing topic/entity tags onto historical publications and analyses
 * matching `TOPIC_BACKFILL_RULES`. Safe to run repeatedly on worker startup or via CLI.
 */
export async function backfillTopicTags(opts: BackfillTopicTagsOptions = {}): Promise<BackfillTopicTagsResult> {
  const dryRun = opts.dryRun ?? false;
  const rules = opts.rules ?? TOPIC_BACKFILL_RULES;
  const store = opts.store ?? defaultStore;
  const log = opts.log;

  let totalPubsUpdated = 0;
  let totalAnalysesUpdated = 0;
  let stopped = false;
  let rulesProcessed = 0;
  const byRule: TopicBackfillRuleResult[] = [];

  for (const rule of rules) {
    if (opts.shouldStop?.()) {
      stopped = true;
      break;
    }

    const candidates = await store.findCandidates(rule);
    rulesProcessed += 1;

    log?.(`[${rule.tag}] (${rule.slug}) - ${rule.description}`);
    log?.(`  Found ${candidates.length} candidate articles.`);

    if (candidates.length === 0) {
      log?.(`  Nothing to update for ${rule.tag}.\n`);
      byRule.push({ tag: rule.tag, slug: rule.slug, candidates: 0, pubsUpdated: 0, analysesUpdated: 0 });
      continue;
    }

    if (log) {
      const sample = candidates.slice(0, 3).map((c) => `"${c.title}"`).join(", ");
      log(`  Sample matches: ${sample}${candidates.length > 3 ? "..." : ""}`);
    }

    if (dryRun) {
      log?.(`  [DRY RUN] Would tag ${candidates.length} publications.\n`);
      byRule.push({ tag: rule.tag, slug: rule.slug, candidates: candidates.length, pubsUpdated: 0, analysesUpdated: 0 });
      continue;
    }

    const articleIds = candidates.map((c) => c.article_id);
    const pubsUpdated = await store.tagPublications(articleIds, rule.tag);
    const analysesUpdated = await store.tagAnalyses(articleIds, rule.tag);

    log?.(`  Updated: ${pubsUpdated} publications, ${analysesUpdated} analyses.\n`);
    totalPubsUpdated += pubsUpdated;
    totalAnalysesUpdated += analysesUpdated;
    byRule.push({ tag: rule.tag, slug: rule.slug, candidates: candidates.length, pubsUpdated, analysesUpdated });
  }

  return { totalPubsUpdated, totalAnalysesUpdated, stopped, rulesProcessed, byRule };
}
