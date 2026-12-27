# 信源

信源在后台“信源”页管理：新建、试抓一次看看抓到什么、改频率、启停、看失败原因和最近的条目。首次启动时，`industry/sources.json` 里的示范信源会被导入。

## 六种信源

| 类型 | 适合 | 需要 |
|---|---|---|
| `rss` | 有 RSS / Atom 的博客、媒体、Substack、公众号转 RSS 服务 | 无 |
| `web_list` | 没有 RSS 的网页列表（新闻页、博客列表、更新日志） | 写选择器；抓不到时可以经 Jina Reader 渲染（按次计费） |
| `json_list` | 返回 JSON 的接口（GitHub Releases 等） | 写字段路径 |
| `x_search` | X（推特）账号 | SocialData 的 key，按请求计费 |
| `mp_account` | 微信公众号 | 极致了（Dajiala）的 key，按请求计费 |
| `external` | 你自己的脚本推送进来的内容 | `INGEST_TOKEN`，见下文 |

每种信源认哪些配置项写在 `packages/backend/src/sources/config-keys.ts`。填了不认识的配置项，保存会被拒绝、抓取会直接失败并在后台显示原因，不会悄悄退回通用解析。

### rss

```json
{ "feedUrl": "https://example.com/feed.xml" }
```

可选：`summaryIsBody`（订阅里的摘要就是全文）、`allowCategories` / `denyCategories`（按订阅里的分类过滤）。

### web_list

```json
{
  "url": "https://example.com/news",
  "itemSelector": "article",
  "linkSelector": "a",
  "titleSelector": "h2",
  "publishedAtSelector": "time"
}
```

- `parseMode`：`html`（默认，用选择器）、`markdown`（经 Jina 渲染后按 Markdown 读）、`docusaurus_changelog`。
- `detail`：列表缺日期、标题或摘要时抓详情页补齐（`publishedAtSelector`、`titleSelector`、`summarySelector` 等）。
- `allowUrlPrefixes` / `denyUrlPrefixes`：只收某些路径下的文章。
- LMSYS Org Blog 使用 `"adapter": "lmsys_blog"`，列表网址和允许前缀均填写 `https://www.lmsys.org/blog/`。

### x_search

```json
{ "query": "from:SomeAccount -filter:replies" }
```

普通账号会被自动合并成一次搜索（每次最多二十几个账号），省请求数。

### mp_account

```json
{ "ghid": "gh_xxxxxxxx", "nickname": "公众号名称" }
```

每个公众号按它的抓取间隔检查一次（查列表按次计费），新文章的正文一并取回。

## 分级、参与方式与全文

- **分级** `tier`：`T1` 官方一手（官网、官方博客、机构）、`T1_5` 官方账号与准官方创作者、`T2` 媒体与个人、`EXCLUDE_MP` 不参与精选。入选门槛按分级不同（`industry/selection.ts`）。
- **参与方式** `participation_mode`：`editorial` 进精选和全部动态；`hot_signal` 不单独展示，只作为“大家在讨论什么”的热度证据；`isolated` 不进任何公开页面。
- **一手** `first_party`：来源是当事方自己。事件页会优先展示一手报道。
- **全文**：`site_fulltext` 决定站内能不能显示全文，`syndicate_fulltext` 决定全文 RSS 能不能带正文。两者**默认都关**，只显示摘要和原文链接；来源明确允许时再打开。公众号、付费墙内容不会因为技术上抓得到就获得全文展示。

## 抓取频率

每个信源有自己的抓取间隔。每天 04:20 会按近 7 天的产出自动调整：产出多的抓得勤，最短 15 分钟；免费信源最长 60 分钟，按次计费的信源最长 120–180 分钟。

抓取失败不推进位置，下次从同一处继续；连续失败的信源在后台标红，每周一会在运营群发一份信源周报（配置了飞书内部群时）。

## 规则：旧文不刷屏

首次发现时原文已经发布超过 48 小时的资料、新信源第一次导入的存量条目、标记为回灌的推送，都按原文时间归档：不进入“今天”，也不推送。这条规则所有入口共用，防止一次性导入历史内容刷屏。

## 外部推送接口

自己写脚本抓的内容，可以推进站里，走和普通采集一样的判重、精选和归组。

```
POST /api/ingest/items
Authorization: Bearer <INGEST_TOKEN>
Content-Type: application/json

{
  "sourceId": "my-crawler",
  "sourceName": "我的抓取脚本",
  "items": [
    { "title": "必填", "url": "必填", "publishedAt": "2026-10-01T08:00:00+08:00", "author": "可选" }
  ]
}
```

- `INGEST_TOKEN` 在 `.env` 里设置，至少 16 位；不设置时接口一律返回 401。
- 每次最多 50 条；每个客户端每分钟最多 10 次。
- 返回 `{"ok": true, "created": <新建条数>}`。缺标题或网址的条目会被跳过，同一请求里重复的网址只取第一条。
- `sourceId` 不存在时会自动建一个 `external` 信源，默认不进公开页面：到后台把它的参与方式改成 `editorial` 才会出现在站上。
- 条目的 `raw._888news.backfill` 为 `true` 时按历史回灌处理（不进入“今天”、不推送）。

## 社交来源外部采集器（Reddit / Telegram / Bluesky）

`scripts/collect-social-sources.ts` 是零依赖的外部采集脚本，把 Reddit、Telegram 公开频道、Bluesky 三种社交来源经上面的外部推送接口送进站里，走同样的判重、精选和归组。适配方式（Reddit 匿名列表 + RSS 降级、Telegram `t.me/s` 公开预览、Bluesky 未登录 AppView）源自 [Thysrael/Horizon](https://github.com/Thysrael/Horizon)（MIT），在此致谢；本实现为 TypeScript 重写，不登录、不带 cookie、不绕过存取控制，被平台挡下时如实报失败。

目标清单在 `industry/social-sources.json`：`reddit`（subreddit、sort、fetchLimit、minScore）、`telegram`（公开频道 username、fetchLimit）、`blueskyUsers`（handle、minLikes、排除回复/转贴）、`blueskyKeywords`（query、minLikes、lang）。每个目标一个信源（`reddit-<版名>`、`telegram-<频道>`、`bluesky-<handle>`、`bluesky-search-<关键词>`），方便在后台逐源调整参与方式。条目优先用外部原文链接当 URL，`raw` 里带平台 metadata（分数、赞数、频道、原文摘录）。

```bash
# 只抓取并打印将送出的 JSON，不需 token、不推送
node scripts/collect-social-sources.ts --dry-run

# 抓取并推送（INGEST_TOKEN 与服务器 .env 同值；NEWS_INGEST_URL 默认 https://news2.david888.com）
INGEST_TOKEN=... node scripts/collect-social-sources.ts

# 只收最近 24 小时（默认 48，与站内旧文规则一致）
node scripts/collect-social-sources.ts --dry-run --since-hours 24
```

- 推送按每请求最多 50 条切批，请求间隔约 7 秒，避开每分钟 10 次的限制；单个目标失败不中断整批，结尾打印各目标条数与失败原因，全部目标失败时 exit code 为 1。
- GitHub Actions 的 `Social collect` workflow 每 30 分钟跑一次（也可手动触发），从 repo secret `INGEST_TOKEN` 读 token；secret 未设置时优雅跳过、不报错。注意 Reddit 匿名存取常被资料中心 IP 挡下（403 或重导向登录页），在 Actions 上可能长期失败，日志会如实显示，其余来源不受影响；RSS 降级不带分数，设了 `minScore` 的版在 RSS 模式下不会送出条目（避免绕过门槛）。
- 新信源第一次推送时自动建立为 `isolated`（不进公开页面）。社交来源建议先在后台「信源」页把参与方式改成 `hot_signal`，只当热度证据、不单独展示；确认质量稳定后再考虑 `editorial`。
