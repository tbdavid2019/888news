import type { RelatedItemRef } from "@888news/contracts/site";
import { displayTags } from "./rules.ts";

export interface RelatedCandidateRow {
  id: string;
  title: string;
  source_name: string;
  timeline_at: Date;
  score: number | null;
  tags: string[];
  category: string | null;
  fact_id: number | null;
}

export interface RelatedTarget {
  id: string;
  tags: string[];
  category: string | null;
  fact_id: number | null;
}

/**
 * Rank and deduplicate candidate articles for "Related / You May Like" recommendations.
 * - Excludes the current article and articles belonging to the same event cluster (fact_id).
 * - Deduplicates candidates sharing the same fact_id so recommendations stay diverse.
 * - Weights entity tags (+3) higher than general topic tags (+2) and same category (+1),
 *   then breaks ties by recency and quality score.
 */
export function rankRelatedItems(
  current: RelatedTarget,
  candidates: RelatedCandidateRow[],
  limit = 5,
): RelatedItemRef[] {
  const currentTags = new Set(current.tags);
  const currentDisplay = new Set(displayTags(current.tags));

  const scored = candidates
    .filter((c) => {
      if (c.id === current.id) return false;
      if (current.fact_id !== null && c.fact_id === current.fact_id) return false;
      return true;
    })
    .map((c) => {
      let overlapScore = 0;
      let matchedTag: string | null = null;
      for (const tag of c.tags) {
        if (!currentTags.has(tag)) continue;
        overlapScore += tag.startsWith("entity:") ? 3 : 2;
        if (!matchedTag && currentDisplay.has(tag)) {
          matchedTag = tag;
        }
      }
      if (current.category && c.category === current.category) {
        overlapScore += 1;
      }
      return { row: c, overlapScore, matchedTag };
    })
    .sort((a, b) => {
      if (b.overlapScore !== a.overlapScore) return b.overlapScore - a.overlapScore;
      const timeDiff = b.row.timeline_at.getTime() - a.row.timeline_at.getTime();
      if (timeDiff !== 0) return timeDiff;
      return (b.row.score ?? 0) - (a.row.score ?? 0);
    });

  const result: RelatedItemRef[] = [];
  const seenFacts = new Set<number>();
  const seenIds = new Set<string>();

  for (const entry of scored) {
    if (result.length >= limit) break;
    if (seenIds.has(entry.row.id)) continue;
    if (entry.row.fact_id !== null) {
      if (seenFacts.has(entry.row.fact_id)) continue;
      seenFacts.add(entry.row.fact_id);
    }
    seenIds.add(entry.row.id);
    result.push({
      id: entry.row.id,
      title: entry.row.title,
      sourceName: entry.row.source_name,
      timelineAt: entry.row.timeline_at.toISOString(),
      score: entry.row.score,
      matchedTag: entry.matchedTag,
    });
  }

  return result;
}
