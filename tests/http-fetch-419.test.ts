import assert from "node:assert/strict";
import http from "node:http";
import { after, test } from "node:test";
import { config } from "@888news/backend/config";
import { BOT_UA, DEFAULT_UA, guardedFetch } from "@888news/backend/lib/http-fetch";

const prevAllowPrivate = config.allowPrivateNetworkFetch;
config.allowPrivateNetworkFetch = true;

const seenUserAgents: Array<{ path: string; method: string; ua: string }> = [];
const server = http.createServer((req, res) => {
  const path = req.url ?? "/";
  const ua = String(req.headers["user-agent"] ?? "");
  seenUserAgents.push({ path, method: req.method ?? "GET", ua });

  if (path === "/always-419") {
    res.writeHead(419, { "content-type": "text/plain" });
    res.end("Sorry");
    return;
  }

  if (ua.startsWith("Mozilla/5.0")) {
    res.writeHead(419, { "content-type": "text/plain" });
    res.end("Sorry");
    return;
  }

  res.writeHead(200, { "content-type": "application/rss+xml; charset=utf-8" });
  res.end("<rss version=\"2.0\"><channel><title>OK</title></channel></rss>");
});

await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;

after(async () => {
  config.allowPrivateNetworkFetch = prevAllowPrivate;
  server.closeAllConnections();
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

test("guardedFetch retries once with BOT_UA when a host rejects DEFAULT_UA with HTTP 419", async () => {
  seenUserAgents.length = 0;
  const res = await guardedFetch(`${base}/rss`, {
    headers: { accept: "application/rss+xml" },
  });
  assert.equal(res.status, 200);
  assert.match(res.text(), /<title>OK<\/title>/);
  assert.deepEqual(seenUserAgents, [
    { path: "/rss", method: "GET", ua: DEFAULT_UA },
    { path: "/rss", method: "GET", ua: BOT_UA },
  ]);
});

test("guardedFetch preserves explicit custom User-Agent and non-idempotent methods on HTTP 419", async () => {
  seenUserAgents.length = 0;
  const custom = await guardedFetch(`${base}/rss`, {
    headers: { "User-Agent": "Mozilla/5.0 (CustomClient/1.0)" },
  });
  assert.equal(custom.status, 419);
  assert.equal(seenUserAgents.length, 1);

  seenUserAgents.length = 0;
  const posted = await guardedFetch(`${base}/rss`, { method: "POST", body: "{}" });
  assert.equal(posted.status, 419);
  assert.equal(seenUserAgents.length, 1);

  seenUserAgents.length = 0;
  const always419 = await guardedFetch(`${base}/always-419`);
  assert.equal(always419.status, 419);
  assert.equal(seenUserAgents.length, 2);
});
