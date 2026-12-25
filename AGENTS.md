# 给 Agent 的说明

这是一个行业热点网站的框架：采集信源、用模型筛选和写作、归组事件、出日报，并通过网站、RSS、公开 API 和 MCP 对外提供。默认配置是一个 AI 行业的示例站。先读 README，再按任务读 `docs/` 里对应的文档。

## 最常见的任务：改成另一个行业

按 `docs/customize.md` 的顺序做。行业相关的一切都在 `industry/`：站名文案（`site.ts`）、分类标签（`taxonomy.ts`）、主题（`topics.json`）、示范信源（`sources.json`）、Podcast 目录（`podcasts.json`）、提示词（`prompts/`）、门槛（`selection.ts`）、模块开关（`features.ts`）、品牌（`brand/`）、条款页（`pages/`）。通常不需要改 `apps/` 和 `packages/`。

这些事要问使用者本人，不要替他决定：站名；要盯哪些信源；什么消息重要、什么是噪声；分类怎么分；条款和隐私说明的内容（`industry/pages/` 是模板，上线前需要他本人确认）。

改评分标准时保留原有结构（内容类型、五个维度加权、噪声压制、安全边界），替换的是“什么算重要”“什么算噪声”的例子。门槛要用使用者标注的样本重新校准（`docs/selection.md`），不要凭感觉改数字。

## 运行与检查

- Node.js 26 直接运行 TypeScript（兼容 24+），后端没有构建步骤。npm workspaces：`apps/*`、`packages/*`、`industry`。
- 本机运行和 Docker 见 `docs/deploy.md`。
- 改完至少跑：
  ```bash
  npm run typecheck
  DATABASE_URL=postgres://127.0.0.1:5432/<名字>_test npm test   # 空库，名字必须以 _test 或 _ci 结尾，先 node scripts/migrate.ts
  npm run build -w @888news/web && npm run test:web
  node scripts/smoke.ts --base http://localhost:3000             # 站点跑起来以后
  ```
- `tests/` 里部分测试用的是示例行业的分类、标签和公司，改了 `industry/taxonomy.ts` 后把这些例子换成新行业的对应项。

## 要守住的规则

- 前端（`apps/web`）只通过 HTTP 读 `apps/api`，数据库、模型调用和密钥只在后端。
- 所有公开出口都从 `packages/backend/src/publication/` 这一个读取层读，新增公开出口也一样。
- 读者打开页面不触发模型调用；模型只在 worker 的任务里调用。
- 付费请求都经过回执（`providers/receipts.ts`）和预算熔断，不要绕开。
- 开发和测试时保持安全阀关闭：`COLLECT_ENABLED`、`MODEL_CALLS_ENABLED`、`BYOK_ENABLED`、`ASK_WEB_SEARCH_ENABLED`、`FEISHU_*_ENABLED`、`INDEXNOW_SUBMIT_ENABLED`、`TURNSTILE_ENABLED`。测试不访问任何外部服务。
- 信源默认只展示摘要和原文链接（`site_fulltext` 关）；只有来源明确允许时才打开全文。
- 公开内容匿名，管理员和访客看到的一样；后台只允许管理员。
- 数据库迁移只做向后兼容的增量，新迁移按编号加在 `database/migrations/` 末尾。
- 不要提交 `.env`、密钥和 `.data/`。
- 不要使用 AIHOT 的名字和 Logo。

## 定期巡檢主題、熱詞與分類（主動維護）

每次進行功能開發、內容優化，或距上次巡檢已隔一段時間時，主動檢查當下產業熱詞與站內主題健康度，不要等使用者逐一點名才調整：

- **主動比對線上資料與最新熱詞**：檢查線上 `/api/site/topics`、`/api/site/hot` 與近期報導關鍵字，確認是否有高聲量的新公司、晶片／基礎設施、模型家族或技術熱詞尚未建主題，以及大廠主力產品／模型名稱是否已更新（例如更名、新代號等）。
- **檢討並淘汰過少或退燒的主題**：統計各主題的總文章數與近 30 天新增數。若主題長期文章極少（例如總數 < 5 且近 30 天無新文）或技術／概念已明顯退燒、被新名詞取代，應主動評估合併、改名或移除。移除 `industry/topics.json` 中的舊主題時，須同步清理其他主題的 `related` 參照，並留意資料庫 `topics` 表中已移除 slug 的清理。
- **四處同步更新**：新增、改名或調整主題與熱詞時，同步對齊：
  1. `industry/topics.json`（主題名稱、繁體中文描述、標籤與關聯主題）
  2. `industry/taxonomy.ts`（`ENTITIES`、`IDENTITY_LEXICON`、`TOPIC_TAGS`、`TAG_SYNONYMS`、`PUBLISHER_DOMAINS`）
  3. `industry/prompts/content-understanding.md`（讓模型打標時辨識最新標籤與產品名）
  4. `industry/topic-backfill.ts`（讓歷史文章於 worker 啟動時自動回補新標籤，亦可由 `scripts/backfill-topic-tags.ts` 手動執行）
- **語系與用語一致**：面向讀者的主題名稱與介紹統一使用繁體中文（台灣慣用語）。

## 写代码与交付

匹配周围代码的写法、命名和注释密度。选能清楚解决问题的简单方案，只定义正在使用的抽象。验证改动涉及的重要行为，不为简单的样式改动写测试。

完成改动并跑完相关验证（typecheck、build、测试）后，直接更新 `CHANGELOG.md` 并 `git commit` & `git push` 到当前分支，不必再询问是否提交或推送。
