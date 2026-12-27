import test from "node:test";
import assert from "node:assert/strict";
import {
  buildTargets,
  chunk,
  filterSince,
  parseBlueskyEntries,
  parseRedditJson,
  parseRedditRss,
  parseTelegramHtml,
  slugify,
  type IngestItem,
} from "../scripts/collect-social-sources.ts";

const since = new Date("2026-12-27T00:00:00Z");
const recent = Math.floor(Date.parse("2026-12-27T12:00:00Z") / 1000);
const old = Math.floor(Date.parse("2026-12-20T12:00:00Z") / 1000);

test("slugify and chunk", () => {
  assert.equal(slugify("MachineLearning"), "machinelearning");
  assert.equal(slugify("simonwillison.net"), "simonwillison-net");
  assert.deepEqual(chunk([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
  assert.deepEqual(chunk([], 50), []);
});

test("filterSince drops old and invalid dates", () => {
  const items: IngestItem[] = [
    { title: "new", url: "https://example.com/1", publishedAt: "2026-12-27T12:00:00Z", raw: {} },
    { title: "old", url: "https://example.com/2", publishedAt: "2026-12-20T12:00:00Z", raw: {} },
    { title: "bad", url: "https://example.com/3", publishedAt: "not-a-date", raw: {} },
  ];
  assert.deepEqual(filterSince(items, since).map((i) => i.title), ["new"]);
});

test("parseRedditJson filters score, stickied and old posts, prefers external URL", () => {
  const payload = {
    data: {
      children: [
        { kind: "t3", data: { title: "Paper discussion", permalink: "/r/ML/comments/1/x/", url: "https://arxiv.org/abs/1", author: "alice", score: 120, num_comments: 30, created_utc: recent } },
        { kind: "t3", data: { title: "Self post", permalink: "/r/ML/comments/2/y/", url: "https://www.reddit.com/r/ML/comments/2/y/", author: "bob", score: 50, created_utc: recent, selftext: "body" } },
        { kind: "t3", data: { title: "Low score", permalink: "/r/ML/comments/3/z/", score: 2, created_utc: recent } },
        { kind: "t3", data: { title: "Stickied", permalink: "/r/ML/comments/4/s/", score: 999, created_utc: recent, stickied: true } },
        { kind: "t3", data: { title: "Old", permalink: "/r/ML/comments/5/o/", score: 999, created_utc: old } },
        { kind: "t1", data: { title: "comment", permalink: "/r/ML/comments/6/c/", score: 999, created_utc: recent } },
      ],
    },
  };
  const items = parseRedditJson(payload, { subreddit: "MachineLearning", minScore: 10 }, since);
  assert.equal(items.length, 2);
  assert.equal(items[0]?.url, "https://arxiv.org/abs/1");
  assert.equal(items[0]?.author, "u/alice");
  assert.equal((items[0]?.raw as { postUrl: string }).postUrl, "https://www.reddit.com/r/ML/comments/1/x/");
  assert.equal(items[1]?.url, "https://www.reddit.com/r/ML/comments/2/y/");
});

test("parseRedditRss parses atom entries", () => {
  const xml = `<?xml version="1.0"?><feed>
    <entry><title>First &amp; foremost</title><link href="https://www.reddit.com/r/ML/comments/1/x/"/><updated>2026-12-27T12:00:00+00:00</updated><author><name>/u/alice</name></author></entry>
    <entry><title>Old one</title><link href="https://www.reddit.com/r/ML/comments/2/y/"/><updated>2026-12-20T12:00:00+00:00</updated></entry>
  </feed>`;
  const items = parseRedditRss(xml, { subreddit: "MachineLearning" }, since);
  assert.equal(items.length, 1);
  assert.equal(items[0]?.title, "First & foremost");
  assert.equal(items[0]?.author, "/u/alice");
  // RSS has no score: a configured minScore must not be silently bypassed.
  assert.deepEqual(parseRedditRss(xml, { subreddit: "MachineLearning", minScore: 10 }, since), []);
});

test("parseTelegramHtml extracts messages, external canonical link and text", () => {
  const html = `
  <div class="tgme_widget_message_wrap"><div class="tgme_widget_message" data-post="zaihuapd/101">
    <div class="tgme_widget_message_text js-message_text" dir="auto">新模型發布<br>詳見 <a href="https://example.com/news">報導</a> 與 <a href="https://t.me/zaihuapd/100">前文</a></div>
    <a class="tgme_widget_message_date"><time datetime="2026-12-27T12:00:00+00:00">12:00</time></a>
  </div></div>
  <div class="tgme_widget_message_wrap"><div class="tgme_widget_message" data-post="zaihuapd/102">
    <div class="tgme_widget_message_text js-message_text" dir="auto">純文字訊息 &amp; 討論</div>
    <time datetime="2026-12-27T13:00:00+00:00">13:00</time>
  </div></div>
  <div class="tgme_widget_message_wrap"><div class="tgme_widget_message" data-post="zaihuapd/90">
    <div class="tgme_widget_message_text js-message_text" dir="auto">舊訊息</div>
    <time datetime="2026-12-20T13:00:00+00:00">13:00</time>
  </div></div>`;
  const items = parseTelegramHtml(html, { channel: "zaihuapd" }, since);
  assert.equal(items.length, 2);
  assert.equal(items[0]?.title, "新模型發布");
  assert.equal(items[0]?.url, "https://example.com/news");
  assert.equal((items[0]?.raw as { msgUrl: string }).msgUrl, "https://t.me/zaihuapd/101");
  assert.equal(items[1]?.url, "https://t.me/zaihuapd/102");
  assert.equal(items[1]?.title, "純文字訊息 & 討論");
});

test("parseBlueskyEntries handles author feed, repost/reply exclusion and external embed", () => {
  const entries = [
    {
      post: {
        uri: "at://did:plc:abc/app.bsky.feed.post/3kxyz",
        author: { handle: "simonwillison.net", displayName: "Simon Willison" },
        record: { text: "New tool release\nwith details", createdAt: "2026-12-27T12:00:00Z" },
        embed: { external: { uri: "https://example.com/tool", title: "Tool" } },
        likeCount: 42,
      },
    },
    {
      reason: { $type: "app.bsky.feed.defs#reasonRepost" },
      post: {
        uri: "at://did:plc:def/app.bsky.feed.post/3kabc",
        author: { handle: "other.bsky.social" },
        record: { text: "reposted", createdAt: "2026-12-27T12:00:00Z" },
        likeCount: 10,
      },
    },
    {
      post: {
        uri: "at://did:plc:abc/app.bsky.feed.post/3kold",
        author: { handle: "simonwillison.net" },
        record: { text: "old", createdAt: "2026-12-20T12:00:00Z" },
        likeCount: 99,
      },
    },
  ];
  const items = parseBlueskyEntries(entries, { excludeReplies: true, excludeReposts: true }, since);
  assert.equal(items.length, 1);
  assert.equal(items[0]?.title, "New tool release");
  assert.equal(items[0]?.url, "https://example.com/tool");
  assert.equal(items[0]?.author, "Simon Willison (@simonwillison.net)");
});

test("parseBlueskyEntries applies minLikes for keyword search posts", () => {
  const posts = [
    { uri: "at://did:plc:a/app.bsky.feed.post/1", author: { handle: "a.bsky.social" }, record: { text: "popular", createdAt: "2026-12-27T12:00:00Z" }, likeCount: 20 },
    { uri: "at://did:plc:b/app.bsky.feed.post/2", author: { handle: "b.bsky.social" }, record: { text: "quiet", createdAt: "2026-12-27T12:00:00Z" }, likeCount: 1 },
  ];
  const items = parseBlueskyEntries(posts, { minLikes: 5 }, since);
  assert.deepEqual(items.map((i) => i.title), ["popular"]);
  assert.equal(items[0]?.url, "https://bsky.app/profile/a.bsky.social/post/1");
});

test("buildTargets assigns one sourceId per target and skips disabled", () => {
  const targets = buildTargets(
    {
      reddit: [{ subreddit: "MachineLearning" }, { subreddit: "off", enabled: false }],
      telegram: [{ channel: "zaihuapd" }],
      blueskyUsers: [{ handle: "simonwillison.net" }],
      blueskyKeywords: [{ query: "open source LLM" }],
    },
    since,
  );
  assert.deepEqual(
    targets.map((t) => t.sourceId),
    ["reddit-machinelearning", "telegram-zaihuapd", "bluesky-simonwillison-net", "bluesky-search-open-source-llm"],
  );
});
