// External social-source collector: Reddit, Telegram public channels, and Bluesky
// pushed into 888news through POST /api/ingest/items (docs/sources.md).
//
// The adapter approach (anonymous Reddit listings with an RSS fallback, Telegram
// t.me/s web previews, unauthenticated Bluesky AppView XRPC) is adapted from
// Thysrael/Horizon (https://github.com/Thysrael/Horizon, MIT). Rewritten in
// TypeScript with no dependencies; no login, no cookies, no access-control bypass.
//
// Usage:
//   node scripts/collect-social-sources.ts --dry-run          # fetch + print JSON, no token needed
//   INGEST_TOKEN=... node scripts/collect-social-sources.ts   # fetch + push to NEWS_INGEST_URL
//   node scripts/collect-social-sources.ts --since-hours 24 --config industry/social-sources.json
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export interface IngestItem {
  title: string;
  url: string;
  publishedAt: string;
  author?: string;
  raw: Record<string, unknown>;
}

export interface RedditTarget {
  subreddit: string;
  sort?: string;
  fetchLimit?: number;
  minScore?: number;
  enabled?: boolean;
}

export interface TelegramTarget {
  channel: string;
  fetchLimit?: number;
  enabled?: boolean;
}

export interface BlueskyUserTarget {
  handle: string;
  fetchLimit?: number;
  minLikes?: number;
  excludeReplies?: boolean;
  excludeReposts?: boolean;
  enabled?: boolean;
}

export interface BlueskyKeywordTarget {
  query: string;
  fetchLimit?: number;
  minLikes?: number;
  lang?: string;
  enabled?: boolean;
}

export interface SocialConfig {
  reddit?: RedditTarget[];
  telegram?: TelegramTarget[];
  blueskyUsers?: BlueskyUserTarget[];
  blueskyKeywords?: BlueskyKeywordTarget[];
}

export interface TargetResult {
  sourceId: string;
  sourceName: string;
  items: IngestItem[];
  error?: string;
}

const USER_AGENT = "888news-collector/1.0 (+https://github.com/tbdavid2019/888news)";
const MAX_BATCH = 50;
const REQUEST_GAP_MS = 7_000; // ingest allows 10 requests/minute/IP
const FETCH_TIMEOUT_MS = 30_000;

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function chunk<T>(list: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

export function filterSince(items: IngestItem[], since: Date): IngestItem[] {
  return items.filter((it) => {
    const t = Date.parse(it.publishedAt);
    return Number.isFinite(t) && t >= since.getTime();
  });
}

function makeTitle(text: string, fallback = ""): string {
  const first = text.split(/\n+/).map((s) => s.trim()).find(Boolean) ?? fallback.trim();
  return first.length > 140 ? `${first.slice(0, 139)}…` : first;
}

function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)));
}

function stripTags(html: string): string {
  return decodeEntities(
    html
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p>/gi, "\n")
      .replace(/<[^>]+>/g, ""),
  )
    .replace(/[ \t]+\n/g, "\n")
    .trim();
}

// ---------------------------------------------------------------- Reddit

interface RedditPost {
  title?: string;
  permalink?: string;
  url?: string;
  author?: string;
  score?: number;
  num_comments?: number;
  created_utc?: number;
  selftext?: string;
  stickied?: boolean;
  over_18?: boolean;
}

export function parseRedditJson(payload: unknown, cfg: RedditTarget, since: Date): IngestItem[] {
  const children =
    (payload as { data?: { children?: { kind?: string; data?: RedditPost }[] } })?.data?.children ?? [];
  const items: IngestItem[] = [];
  for (const child of children) {
    if (child.kind !== "t3" || !child.data) continue;
    const post = child.data;
    if (!post.title || !post.permalink || post.stickied) continue;
    if ((post.score ?? 0) < (cfg.minScore ?? 0)) continue;
    const publishedAt = new Date((post.created_utc ?? 0) * 1000);
    if (!Number.isFinite(publishedAt.getTime()) || publishedAt < since) continue;
    const postUrl = `https://www.reddit.com${post.permalink}`;
    const external = post.url && !post.url.includes("reddit.com") ? post.url : null;
    items.push({
      title: post.title.trim(),
      url: external ?? postUrl,
      publishedAt: publishedAt.toISOString(),
      author: post.author ? `u/${post.author}` : undefined,
      raw: {
        platform: "reddit",
        subreddit: cfg.subreddit,
        postUrl,
        score: post.score ?? null,
        numComments: post.num_comments ?? null,
        selftext: (post.selftext ?? "").slice(0, 2000) || null,
        via: "json",
      },
    });
    if (items.length >= (cfg.fetchLimit ?? 25)) break;
  }
  return items;
}

export function parseRedditRss(xml: string, cfg: RedditTarget, since: Date): IngestItem[] {
  // RSS entries carry no score, so a configured minScore cannot be verified;
  // omit entries rather than silently bypassing the threshold.
  if ((cfg.minScore ?? 0) > 0) return [];
  const items: IngestItem[] = [];
  for (const entry of xml.split(/<entry>/).slice(1)) {
    const title = decodeEntities(entry.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? "").trim();
    const link = entry.match(/<link[^>]+href="([^"]+)"/)?.[1] ?? "";
    const updated = entry.match(/<(?:updated|published)>([^<]+)<\//)?.[1] ?? "";
    const author = decodeEntities(entry.match(/<author>[\s\S]*?<name>([\s\S]*?)<\/name>/)?.[1] ?? "").trim();
    const publishedAt = new Date(updated);
    if (!title || !link || !Number.isFinite(publishedAt.getTime()) || publishedAt < since) continue;
    items.push({
      title,
      url: decodeEntities(link),
      publishedAt: publishedAt.toISOString(),
      author: author || undefined,
      raw: { platform: "reddit", subreddit: cfg.subreddit, postUrl: decodeEntities(link), score: null, via: "rss" },
    });
    if (items.length >= (cfg.fetchLimit ?? 25)) break;
  }
  return items;
}

async function fetchReddit(cfg: RedditTarget, since: Date): Promise<IngestItem[]> {
  const sort = cfg.sort ?? "hot";
  const limit = Math.min(cfg.fetchLimit ?? 25, 100);
  const failures: string[] = [];
  // Anonymous listing JSON first, RSS as fallback. Reddit blocks many datacenter
  // IPs outright (403 / login redirect); that is reported, never worked around.
  const jsonUrls = [
    `https://www.reddit.com/r/${cfg.subreddit}/${sort}.json?limit=${limit}&raw_json=1`,
    `https://old.reddit.com/r/${cfg.subreddit}/${sort}.json?limit=${limit}&raw_json=1`,
  ];
  for (const url of jsonUrls) {
    try {
      const res = await fetchWithRetry(url, { accept: "application/json" });
      if (new URL(res.url).pathname.replace(/\/$/, "") === "/login") throw new Error("redirected to login");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload: unknown = await res.json();
      return parseRedditJson(payload, cfg, since);
    } catch (err) {
      failures.push(`json ${new URL(url).host}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  try {
    const res = await fetchWithRetry(`https://www.reddit.com/r/${cfg.subreddit}/${sort}/.rss`, {
      accept: "application/atom+xml,application/xml,text/xml,*/*",
    });
    if (new URL(res.url).pathname.replace(/\/$/, "") === "/login") throw new Error("redirected to login");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return parseRedditRss(await res.text(), cfg, since);
  } catch (err) {
    failures.push(`rss: ${err instanceof Error ? err.message : String(err)}`);
  }
  throw new Error(`anonymous Reddit access failed (${failures.join("; ")})`);
}

// ---------------------------------------------------------------- Telegram

export function parseTelegramHtml(html: string, cfg: TelegramTarget, since: Date): IngestItem[] {
  const blocks = html.split(/<div class="tgme_widget_message[ "]/).slice(1);
  const items: IngestItem[] = [];
  for (const block of blocks) {
    const dataPost = block.match(/data-post="([^"]+)"/)?.[1] ?? "";
    const msgId = dataPost.split("/").pop() ?? "";
    const datetime = block.match(/<time[^>]+datetime="([^"]+)"/)?.[1] ?? "";
    const publishedAt = new Date(datetime);
    if (!msgId || !Number.isFinite(publishedAt.getTime()) || publishedAt < since) continue;
    const textHtml = block.match(/<div class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? "";
    const text = stripTags(textHtml);
    if (!text) continue;
    const msgUrl = `https://t.me/${cfg.channel}/${msgId}`;
    const links = [...textHtml.matchAll(/href="([^"]+)"/g)].map((m) => decodeEntities(m[1] ?? ""));
    const external = links.find((href) => {
      try {
        return !["t.me", "telegram.me", "telegram.dog"].includes(new URL(href).host);
      } catch {
        return false;
      }
    });
    items.push({
      title: makeTitle(text),
      url: external ?? msgUrl,
      publishedAt: publishedAt.toISOString(),
      author: cfg.channel,
      raw: { platform: "telegram", channel: cfg.channel, msgUrl, text: text.slice(0, 2000) },
    });
  }
  return items.slice(-(cfg.fetchLimit ?? 20));
}

async function fetchTelegram(cfg: TelegramTarget, since: Date): Promise<IngestItem[]> {
  const failures: string[] = [];
  for (const base of ["https://t.me/s", "https://telegram.me/s", "https://telegram.dog/s"]) {
    try {
      const res = await fetchWithRetry(`${base}/${cfg.channel}`, { accept: "text/html" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const html = await res.text();
      if (!html.includes("tgme_widget_message") && html.includes("tgme_page")) {
        throw new Error("landing page instead of channel preview (public channel required)");
      }
      return parseTelegramHtml(html, cfg, since);
    } catch (err) {
      failures.push(`${base}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  throw new Error(`all Telegram preview endpoints failed (${failures.join("; ")})`);
}

// ---------------------------------------------------------------- Bluesky

interface BlueskyPost {
  uri?: string;
  author?: { handle?: string; displayName?: string };
  record?: { text?: string; createdAt?: string; reply?: unknown; embed?: unknown };
  embed?: unknown;
  likeCount?: number;
  indexedAt?: string;
}

function externalEmbed(embed: unknown): { uri?: string; title?: string } {
  const e = embed as { external?: { uri?: string; title?: string }; $type?: string } | null;
  if (e?.external?.uri) return e.external;
  return {};
}

export function parseBlueskyEntries(
  entries: unknown[],
  opts: { minLikes?: number; fetchLimit?: number; excludeReplies?: boolean; excludeReposts?: boolean },
  since: Date,
): IngestItem[] {
  const items: IngestItem[] = [];
  for (const entry of entries) {
    const wrap = entry as { post?: BlueskyPost; reason?: { $type?: string } };
    const post: BlueskyPost = wrap.post ?? (entry as BlueskyPost);
    if (opts.excludeReposts && wrap.reason?.$type?.includes("reasonRepost")) continue;
    if (opts.excludeReplies && post.record?.reply) continue;
    const rkey = (post.uri ?? "").replace(/\/$/, "").split("/").pop() ?? "";
    const handle = (post.author?.handle ?? "").replace(/^@/, "");
    if (!rkey || !handle) continue;
    const publishedAt = new Date(post.record?.createdAt ?? post.indexedAt ?? "");
    if (!Number.isFinite(publishedAt.getTime()) || publishedAt < since) continue;
    if ((post.likeCount ?? 0) < (opts.minLikes ?? 0)) continue;
    const text = (post.record?.text ?? "").trim();
    const external = externalEmbed(post.embed ?? post.record?.embed);
    const title = makeTitle(text, external.title ?? "");
    if (!title) continue;
    const postUrl = `https://bsky.app/profile/${handle}/post/${rkey}`;
    items.push({
      title,
      url: external.uri ?? postUrl,
      publishedAt: publishedAt.toISOString(),
      author: post.author?.displayName ? `${post.author.displayName} (@${handle})` : `@${handle}`,
      raw: {
        platform: "bluesky",
        handle,
        postUrl,
        likeCount: post.likeCount ?? null,
        text: text.slice(0, 2000) || null,
      },
    });
    if (items.length >= (opts.fetchLimit ?? 30)) break;
  }
  return items;
}

async function fetchBlueskyUser(cfg: BlueskyUserTarget, since: Date): Promise<IngestItem[]> {
  const params = new URLSearchParams({
    actor: cfg.handle,
    limit: String(Math.min(cfg.fetchLimit ?? 30, 100)),
    filter: cfg.excludeReplies === false ? "posts_with_replies" : "posts_no_replies",
  });
  const res = await fetchWithRetry(
    `https://public.api.bsky.app/xrpc/app.bsky.feed.getAuthorFeed?${params}`,
    { accept: "application/json" },
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const payload = (await res.json()) as { feed?: unknown[] };
  return parseBlueskyEntries(
    payload.feed ?? [],
    { minLikes: cfg.minLikes, fetchLimit: cfg.fetchLimit, excludeReplies: cfg.excludeReplies !== false, excludeReposts: cfg.excludeReposts !== false },
    since,
  );
}

async function fetchBlueskyKeyword(cfg: BlueskyKeywordTarget, since: Date): Promise<IngestItem[]> {
  const params = new URLSearchParams({
    q: cfg.query,
    limit: String(Math.min(cfg.fetchLimit ?? 30, 100)),
    sort: "latest",
    since: since.toISOString(),
  });
  if (cfg.lang) params.set("lang", cfg.lang);
  // public.api.bsky.app rejects anonymous searchPosts; api.bsky.app accepts it.
  const res = await fetchWithRetry(`https://api.bsky.app/xrpc/app.bsky.feed.searchPosts?${params}`, {
    accept: "application/json",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const payload = (await res.json()) as { posts?: unknown[] };
  return parseBlueskyEntries(payload.posts ?? [], { minLikes: cfg.minLikes, fetchLimit: cfg.fetchLimit }, since);
}

// ---------------------------------------------------------------- plumbing

async function fetchWithRetry(url: string, opts: { accept: string }): Promise<Response> {
  const attempt = () =>
    fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: opts.accept },
      redirect: "follow",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
  let res = await attempt();
  if (res.status === 429) {
    const retryAfter = Number(res.headers.get("retry-after"));
    const waitMs = Number.isFinite(retryAfter) && retryAfter > 0 ? Math.min(retryAfter, 60) * 1000 : 5_000;
    await sleep(waitMs);
    res = await attempt();
  }
  return res;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

interface Target {
  sourceId: string;
  sourceName: string;
  run: () => Promise<IngestItem[]>;
}

export function buildTargets(config: SocialConfig, since: Date): Target[] {
  const targets: Target[] = [];
  for (const cfg of config.reddit ?? []) {
    if (cfg.enabled === false) continue;
    targets.push({
      sourceId: `reddit-${slugify(cfg.subreddit)}`,
      sourceName: `Reddit r/${cfg.subreddit}`,
      run: () => fetchReddit(cfg, since),
    });
  }
  for (const cfg of config.telegram ?? []) {
    if (cfg.enabled === false) continue;
    targets.push({
      sourceId: `telegram-${slugify(cfg.channel)}`,
      sourceName: `Telegram @${cfg.channel}`,
      run: () => fetchTelegram(cfg, since),
    });
  }
  for (const cfg of config.blueskyUsers ?? []) {
    if (cfg.enabled === false) continue;
    targets.push({
      sourceId: `bluesky-${slugify(cfg.handle)}`,
      sourceName: `Bluesky @${cfg.handle}`,
      run: () => fetchBlueskyUser(cfg, since),
    });
  }
  for (const cfg of config.blueskyKeywords ?? []) {
    if (cfg.enabled === false) continue;
    targets.push({
      sourceId: `bluesky-search-${slugify(cfg.query)}`,
      sourceName: `Bluesky 搜尋「${cfg.query}」`,
      run: () => fetchBlueskyKeyword(cfg, since),
    });
  }
  return targets;
}

async function pushResult(
  result: TargetResult,
  ingestUrl: string,
  token: string,
  firstRequest: boolean,
): Promise<{ created: number; requests: number }> {
  let created = 0;
  let requests = 0;
  for (const batch of chunk(result.items, MAX_BATCH)) {
    if (!firstRequest || requests > 0) await sleep(REQUEST_GAP_MS);
    const res = await fetch(`${ingestUrl.replace(/\/$/, "")}/api/ingest/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, "User-Agent": USER_AGENT },
      body: JSON.stringify({ sourceId: result.sourceId, sourceName: result.sourceName, items: batch }),
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    requests += 1;
    if (!res.ok) throw new Error(`ingest HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const body = (await res.json()) as { created?: number };
    created += body.created ?? 0;
  }
  return { created, requests };
}

function parseArgs(argv: string[]): { dryRun: boolean; sinceHours: number; configPath: string } {
  const here = dirname(fileURLToPath(import.meta.url));
  let dryRun = false;
  let sinceHours = 48;
  let configPath = join(here, "..", "industry", "social-sources.json");
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--dry-run") dryRun = true;
    else if (arg === "--since-hours") sinceHours = Number(argv[++i]);
    else if (arg === "--config") configPath = argv[++i] ?? configPath;
    else throw new Error(`unknown argument: ${arg}`);
  }
  if (!Number.isFinite(sinceHours) || sinceHours <= 0) throw new Error("--since-hours must be a positive number");
  return { dryRun, sinceHours, configPath };
}

async function main(): Promise<void> {
  const { dryRun, sinceHours, configPath } = parseArgs(process.argv.slice(2));
  const config = JSON.parse(await readFile(configPath, "utf8")) as SocialConfig;
  const since = new Date(Date.now() - sinceHours * 3600_000);
  const targets = buildTargets(config, since);
  if (!targets.length) throw new Error(`no enabled targets in ${configPath}`);

  const results: TargetResult[] = [];
  for (const target of targets) {
    try {
      const items = filterSince(await target.run(), since);
      results.push({ sourceId: target.sourceId, sourceName: target.sourceName, items });
      console.error(`[ok] ${target.sourceId}: ${items.length} items`);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      results.push({ sourceId: target.sourceId, sourceName: target.sourceName, items: [], error: message });
      console.error(`[fail] ${target.sourceId}: ${message}`);
    }
  }

  const succeeded = results.filter((r) => !r.error).length;
  if (dryRun) {
    console.log(JSON.stringify({ dryRun: true, since: since.toISOString(), results }, null, 2));
    console.error(`dry-run: ${succeeded}/${results.length} targets ok, ${results.reduce((n, r) => n + r.items.length, 0)} items, nothing pushed`);
  } else {
    const token = process.env.INGEST_TOKEN ?? "";
    if (token.length < 16) throw new Error("INGEST_TOKEN env var is required (>= 16 chars) unless --dry-run");
    const ingestUrl = process.env.NEWS_INGEST_URL ?? "https://news2.david888.com";
    let first = true;
    let totalCreated = 0;
    let pushAttempted = 0;
    let pushFailed = 0;
    for (const result of results) {
      if (result.error || !result.items.length) continue;
      pushAttempted += 1;
      try {
        const { created, requests } = await pushResult(result, ingestUrl, token, first);
        if (requests > 0) first = false;
        totalCreated += created;
        console.error(`[push] ${result.sourceId}: sent ${result.items.length}, created ${created}`);
      } catch (err) {
        // One source failing to push must not stop the remaining sources.
        pushFailed += 1;
        first = false;
        console.error(`[push-fail] ${result.sourceId}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
    console.error(`done: ${succeeded}/${results.length} targets ok, created ${totalCreated}, push failures ${pushFailed}`);
    if (pushAttempted > 0 && pushFailed === pushAttempted) process.exitCode = 1;
  }
  if (succeeded === 0) process.exitCode = 1;
}

const invokedDirectly = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (invokedDirectly) {
  main().catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exitCode = 1;
  });
}
