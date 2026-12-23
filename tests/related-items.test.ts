import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { rankRelatedItems, type RelatedCandidateRow } from "../packages/backend/src/publication/related.ts";

function makeRow(overrides: Partial<RelatedCandidateRow> & { id: string }): RelatedCandidateRow {
  return {
    title: `Title ${overrides.id}`,
    source_name: "Test Source",
    timeline_at: new Date("2026-12-22T12:00:00Z"),
    score: 80,
    tags: [],
    category: "ai-models",
    fact_id: null,
    ...overrides,
  };
}

describe("rankRelatedItems", () => {
  it("excludes self and same-fact duplicates, and deduplicates candidates sharing a fact_id", () => {
    const current = {
      id: "cur",
      tags: ["entity:google", "Google", "Agent"],
      category: "ai-models",
      fact_id: 100,
    };
    const candidates = [
      makeRow({ id: "cur", tags: ["entity:google", "Google", "Agent"], fact_id: 100 }),
      makeRow({ id: "same-fact", tags: ["entity:google", "Google", "Agent"], fact_id: 100 }),
      makeRow({ id: "dup-1", tags: ["entity:google", "Google"], fact_id: 200, timeline_at: new Date("2026-12-22T10:00:00Z") }),
      makeRow({ id: "dup-2", tags: ["entity:google", "Google"], fact_id: 200, timeline_at: new Date("2026-12-22T09:00:00Z") }),
      makeRow({ id: "other", tags: ["Agent"], fact_id: 300 }),
    ];

    const result = rankRelatedItems(current, candidates, 5);
    assert.deepEqual(result.map((r) => r.id), ["dup-1", "other"]);
    assert.equal(result[0].matchedTag, "Google");
    assert.equal(result[1].matchedTag, "Agent");
  });

  it("prioritizes entity + tag overlap over category-only match and respects recency tie-breaker", () => {
    const current = {
      id: "cur",
      tags: ["entity:google", "Google", "模型發布", "Agent"],
      category: "ai-models",
      fact_id: null,
    };
    const candidates = [
      makeRow({ id: "cat-only", tags: ["政策"], category: "ai-models", timeline_at: new Date("2026-12-23T01:00:00Z") }),
      makeRow({ id: "tag-only", tags: ["Agent"], category: "ai-products", timeline_at: new Date("2026-12-22T01:00:00Z") }),
      makeRow({ id: "entity-old", tags: ["entity:google", "Google"], category: "industry", timeline_at: new Date("2026-12-20T01:00:00Z") }),
      makeRow({ id: "entity-new", tags: ["entity:google", "Google"], category: "industry", timeline_at: new Date("2026-12-22T05:00:00Z") }),
      makeRow({ id: "best", tags: ["entity:google", "Google", "Agent"], category: "ai-models", timeline_at: new Date("2026-12-21T01:00:00Z") }),
    ];

    const result = rankRelatedItems(current, candidates, 4);
    assert.deepEqual(result.map((r) => r.id), ["best", "entity-new", "entity-old", "tag-only"]);
  });

  it("never exposes internal entity: prefix as matchedTag", () => {
    const current = {
      id: "cur",
      tags: ["entity:openai"],
      category: "ai-models",
      fact_id: null,
    };
    const candidates = [
      makeRow({ id: "a", tags: ["entity:openai"] }),
    ];
    const result = rankRelatedItems(current, candidates, 5);
    assert.equal(result.length, 1);
    assert.equal(result[0].matchedTag, null);
  });
});
