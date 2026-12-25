import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { CATEGORY_TAGS, ENTITIES, ENTITY_TAGS, TOPIC_TAGS } from "@888news/industry/taxonomy";
import { TOPIC_BACKFILL_RULES } from "@888news/industry/topic-backfill";
import { backfillTopicTags, type TopicBackfillStore } from "@888news/backend/publication/topic-backfill";

describe("TOPIC_BACKFILL_RULES integrity", () => {
  const { topics } = JSON.parse(readFileSync(new URL("../industry/topics.json", import.meta.url), "utf8")) as {
    topics: Array<{ slug: string; entityId?: string | null; tags: string[] }>;
  };
  const topicBySlug = new Map(topics.map((t) => [t.slug, t]));
  const validNonEntityTags = new Set<string>([...CATEGORY_TAGS, ...TOPIC_TAGS, ...ENTITY_TAGS]);

  it("maps every rule to an existing topic slug, valid tag, and compilable regex", () => {
    assert.ok(TOPIC_BACKFILL_RULES.length > 0);
    for (const rule of TOPIC_BACKFILL_RULES) {
      const topic = topicBySlug.get(rule.slug);
      assert.ok(topic, `Backfill rule slug "${rule.slug}" missing in industry/topics.json`);
      if (rule.tag.startsWith("entity:")) {
        const entityId = rule.tag.slice("entity:".length);
        assert.ok(entityId in ENTITIES, `Entity "${entityId}" missing in ENTITIES`);
        assert.equal(topic.entityId, entityId, `Topic "${rule.slug}" should have entityId="${entityId}"`);
      } else {
        assert.ok(validNonEntityTags.has(rule.tag), `Tag "${rule.tag}" missing in taxonomy tag sets`);
        assert.ok(topic.tags.includes(rule.tag), `Topic "${rule.slug}" should include tag "${rule.tag}"`);
      }
      assert.doesNotThrow(() => new RegExp(rule.regex, "i"), `Invalid regex for ${rule.slug}`);
    }
  });
});

describe("backfillTopicTags", () => {
  function createMemoryStore(rows: Array<{ article_id: string; title: string; search_text: string; pubTags: string[]; analysisTags: string[] }>): TopicBackfillStore {
    return {
      async findCandidates(rule) {
        const re = new RegExp(rule.regex, "i");
        return rows
          .filter((r) => re.test(r.search_text) && !r.pubTags.includes(rule.tag))
          .map((r) => ({ article_id: r.article_id, title: r.title }));
      },
      async tagPublications(articleIds, tag) {
        let count = 0;
        for (const r of rows) {
          if (articleIds.includes(r.article_id) && !r.pubTags.includes(tag)) {
            r.pubTags.push(tag);
            count += 1;
          }
        }
        return count;
      },
      async tagAnalyses(articleIds, tag) {
        let count = 0;
        for (const r of rows) {
          if (articleIds.includes(r.article_id) && !r.analysisTags.includes(tag)) {
            r.analysisTags.push(tag);
            count += 1;
          }
        }
        return count;
      },
    };
  }

  it("is idempotent across repeated startup runs", async () => {
    const rows = [
      { article_id: "a1", title: "PyTorch Inductor update", search_text: "PyTorch Inductor update", pubTags: ["程式開發"], analysisTags: ["程式開發"] },
      { article_id: "a2", title: "n8n webhook guide", search_text: "n8n webhook guide", pubTags: ["entity:n8n"], analysisTags: ["entity:n8n"] },
    ];
    const store = createMemoryStore(rows);
    const rules = TOPIC_BACKFILL_RULES.filter((r) => r.slug === "pytorch" || r.slug === "n8n");

    const first = await backfillTopicTags({ rules, store });
    assert.equal(first.totalPubsUpdated, 1);
    assert.equal(first.totalAnalysesUpdated, 1);
    assert.deepEqual(rows[0]!.pubTags, ["程式開發", "entity:pytorch"]);
    assert.deepEqual(rows[1]!.pubTags, ["entity:n8n"]);

    const second = await backfillTopicTags({ rules, store });
    assert.equal(second.totalPubsUpdated, 0);
    assert.equal(second.totalAnalysesUpdated, 0);
  });

  it("supports dryRun without mutating rows and stops when requested", async () => {
    const rows = [
      { article_id: "a1", title: "PyTorch Inductor", search_text: "PyTorch Inductor", pubTags: [], analysisTags: [] },
      { article_id: "a2", title: "n8n webhook", search_text: "n8n webhook", pubTags: [], analysisTags: [] },
    ];
    const store = createMemoryStore(rows);
    const rules = TOPIC_BACKFILL_RULES.filter((r) => r.slug === "pytorch" || r.slug === "n8n");

    const dry = await backfillTopicTags({ rules, store, dryRun: true });
    assert.equal(dry.totalPubsUpdated, 0);
    assert.equal(dry.byRule[0]!.candidates, 1);
    assert.deepEqual(rows[0]!.pubTags, []);

    let checks = 0;
    const stopped = await backfillTopicTags({
      rules,
      store,
      shouldStop: () => ++checks > 1,
    });
    assert.equal(stopped.stopped, true);
    assert.equal(stopped.rulesProcessed, 1);
  });
});
