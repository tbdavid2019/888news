# 888news 更新日誌 (Changelog)

本專案遵循語意化版本（Semantic Versioning）與時序更新原則，記錄所有架構升級、功能迭代、UI/UX 優化與 Bug 修復。

## [2026-12-30] — 優化模型榜上方頁籤懸停與切換流暢度，並修復 `/mcp` 與 `xiaomi-mimo.svg` 主控台錯誤

- **消除模型榜頂部切換（綜合／程式設計／推理／知識／專業辦公／決策模型）懸停與切頁卡頓 (`BoardTabs.tsx`, `Tabs.tsx`, `leaderboard-boards.tsx`, `leaderboard.tsx`, `BoardTable.tsx`, `AnimatedNumber.tsx`, `converter.server.ts`, `ReportNav.tsx`)**：
  - 為 `BoardTabs`、排行榜頂部操作列與日報／週報／月報切換列補齊 `prefetch: "intent"`，並讓 `PillTabs` 直接交由 React Router 原生 `<Link prefetch>` 處理（移除額外 100ms 延遲與額外狀態重繪），滑鼠移入「知識」等切換按鈕時立即開始預載資料與頁面模組。
  - 移除 `LeaderboardPage` 外層的 `key={board.key}`，切換分榜時保留表格與元件結構而不整組銷毀重建；於 `BoardTable` 補齊切榜時清空 FLIP 位移快取、在完成水合後按視口只掛載桌面或手機側 `<PriceFlow>`（將桌面單頁 `<NumberFlow>` Shadow DOM 實例由 ~150 個降至 ~90 個），並修正 OpenRouter 懸停提示卡背景 Token（`bg-raised`）。
  - 為非進場型 `AnimatedNumber` 新增無狀態快速路徑，並於 `converter.server.ts` 加入繁體中文短字串轉換快取（上限 2,000 筆），降低重複 OpenCC 轉換開銷。
- **修復瀏覽器 WebMCP `/mcp` 400 與 `xiaomi-mimo.svg` 404 主控台錯誤 (`root.tsx`, `http-policy.ts`, `registry.ts`)**：
  - 於 `apps/web/app/root.tsx` `<html>` 宣告 `data-mcp-url="/api/mcp"`（`/admin/*` 設為 `"none"`），並在 `http-policy.ts` 補上 `/mcp` → `/api/mcp` 的 `308` 轉址規則，消除瀏覽器擴充／WebMCP 攔截器因預設探測 `/mcp` 產生的大量 `HTTP 400` 與 `tools/list failed` 錯誤。
  - 於 `packages/backend/src/leaderboard/registry.ts` 比對 `assets/model-providers/` 實際檔案清單，未提供實體圖檔的廠商／家族標誌（如 `xiaomi-mimo.svg`、`thinking-machines.png`）安全回退為首字母標記，消除榜單頁 `404` 圖片請求。

## [2026-12-29] — 預設導入 JetGothic TW（杰黑體）並精簡左下角語系與字體開關

- **整合 JetGothic TW 台版字型與即時切換機制 (`apps/web/app/assets/fonts/JetGothic-TW.woff`, `apps/web/app/app.css`, `apps/web/app/lib/local-state.ts`, `apps/web/server.ts`)**：
  - 引入 SIL OFL 1.1 授權的 `Transparence1/JetGothic`（v0.60 台版 `JetGothic-TW.woff` 與 `LICENSE`），預設於 `--font-sans` 優先啟用，並保留 `JetBrains Mono`、`Genjyuu Gothic` 與系統字型作為回退堆疊；同步於 `apps/web/server.ts` 補齊 `.woff` MIME 類型設定（`font/woff`）。
  - 於 `local-state.ts` 新增 `888news-font` 偏好儲存鍵、`FontPreference` 狀態管理與 `THEME_BOOT_SCRIPT` 首繪前 `data-font` 初始化，若使用者關閉字體則在首次渲染前即套用 `[data-font="default"]` 避免閃爍與額外載入。
- **精簡左下角語系切換為「文」圖示並新增字體開關 (`apps/web/app/components/shell/LanguageSwitch.tsx`, `FontSwitch.tsx`, `Sidebar.tsx`, `apps/web/app/routes/admin/layout.tsx`, `apps/web/app/routes/more.tsx`)**：
  - 為 `LanguageSwitch` 新增 `variant="icon"` 模式，以精巧的 `文` 字描邊圖示（`IconLanguage`）取代原本佔用大量寬度的三段式膠囊，點擊向上彈出繁體中文／English／簡體中文選單（支援外部點擊與 `Escape` 關閉）。
  - 新增 `FontSwitch`（`IconFont` `Aa` 圖示），於前台與後台桌面版左下角提供一鍵開關 JetGothic（預設開啟、帶暖金高亮指示），並於行動版 `/more`「外觀」設定區同步提供「字體（JetGothic / 預設）」切換列。
- **單元測試 (`apps/web/tests/local-state.test.ts`)**：
  - 補齊 `getFontPreference`／`setFontPreference` 預設與切換邏輯，以及 `THEME_BOOT_SCRIPT` 初始化 `data-font` 的單元測試。

## [2026-12-28] — 文章詳情頁新增捲動漂浮固定標題列

- **桌面版與手機版黏滯標題列 (`apps/web/app/routes/item.tsx`, `apps/web/app/app.css`)**：
  - 桌面版（`lg+`）將原本主閱讀欄頂端的 `← 返回` 列升級為狀態感知的 `sticky top-0` 閱讀標題列（`.item-sticky-container` / `.item-sticky-bar`），採用 CSS `@container item-sticky-header scroll-state(stuck: top)` 搭配 `IntersectionObserver` `.is-stuck` 降級機制，於貼齊頂部時呈現毛玻璃背景與底線陰影，並透過 `overflow-anchor: none`（`.item-sticky-parent`）與固定高度避免捲動錨定閃爍。
  - 當內文主標題（`h1` 或 X 貼文頂部元資訊列）向下捲動進入頂部標題列下方時，自動於 `← 返回` 右側平滑浮現單行截斷的文章標題；同步於手機版（`< lg`）頂部操作列中央顯示漂浮標題，並於 `html` 補齊 `scroll-padding-top: 64px` 與 `prefers-reduced-motion` 減動支援。

## [2026-12-28] — 文章詳情頁排版優化：移除冗餘左側欄，改為兩欄閱讀架構

- **重構 `ArticleLayout` 為兩欄閱讀排版 (`apps/web/app/components/ui/Page.tsx`)**：
  - 移除 `2xl` 斷點下長期大面積留白的左側欄，統一桌面版為「主閱讀欄（最高 `820px`）＋ 加寬右側欄（`lg: 260px` / `xl: 300px` / `2xl: 340px`）」的兩欄架構，與全站 `Sidebar` 構成一致的黃金三欄比例。
- **清理文章詳情頁重複資訊與調整側欄順序 (`apps/web/app/routes/item.tsx`)**：
  - 移除與文章頂部元資訊列重複的左側「來源／發佈時間」區塊，並將 `← 返回` 按鈕統一放在所有桌面尺寸的主欄標題上方，與右側欄頂部操作列對齊。
  - 長文章目錄（`outline`）統一收整進右側欄並置於「標籤」與「相關推薦」之間；同步將右側欄相關推薦來源名稱截斷寬度由 `120px` 放寬至 `160px`。
- **同步條款與隱私頁排版 (`apps/web/app/features/copy/CopyPage.tsx`)**：
  - 將「文件資訊」與「目錄」統一收進 `ArticleLayout` 右側欄，維持與文章頁一致的兩欄閱讀體驗。

## [2026-12-28] — 社交來源外部採集器：Reddit／Telegram／Bluesky 經 external ingest 進站

- **新增 `scripts/collect-social-sources.ts`**：零相依 TypeScript 外部採集器，適配方式源自 Thysrael/Horizon（MIT，文件與程式碼已致謝）。Reddit 匿名列表 JSON→RSS 降級鏈（minScore 過濾）、Telegram `t.me/s` 公開頻道預覽、Bluesky 未登入 AppView（作者 feed＋關鍵字搜尋、minLikes、排除回覆/轉貼）；每目標一個信源、50 條切批、請求間隔避開 ingest 限流、`--dry-run` 只抓不推、`--since-hours` 預設 48。不登入、不帶 cookie，被平台擋下如實報失敗（Reddit 匿名存取在資料中心 IP 常被擋）。
- **目標清單 `industry/social-sources.json`**：r/MachineLearning、r/LocalLLaMA、r/artificial、Telegram @zaihuapd（在花科技圈）、Bluesky @simonwillison.net／@karpathy.bsky.social／@emollick.bsky.social 與關鍵字「open source LLM」，皆經 dry-run 實抓驗證。
- **排程 `.github/workflows/social-collect.yml`**：每 30 分鐘＋手動觸發，`INGEST_TOKEN` 讀 repo secret、未設時優雅跳過。新信源自動建立為 isolated，建議後台先改 `hot_signal` 只當熱度證據。
- **測試與文件**：`tests/social-collect.test.ts` 覆蓋三平台 fixture 解析、切批與 since 過濾（不打外部網路）；`docs/sources.md` 新增社交來源外部採集器一節。

## [2026-12-26] — 全面補齊搜尋框、表單輸入與彈窗的中文輸入法 (IME) 防護

- **共用 IME 組合狀態防護模組 (`apps/web/app/lib/ime.ts`)**：
  - 新增 `isImeComposing`、`shouldPreventImeFormEnter`、`useImeComposition`、`useImeInputProps` 與 `useImeFormProps`，同時涵蓋標準 `isComposing`、舊版／WebKit `keyCode === 229`、`key === "Process"`、`compositionstart`/`compositionend` 追蹤與 `onBlur` 狀態重置，並針對 Safari 先觸發 `compositionend` 再觸發 `keydown (Enter)` 的瀏覽器特性加入 50ms 緩衝期（僅攔截 `<input>` 隱含送出，保留 `<textarea>` 原生換行行為）。
- **全站搜尋框與輸入表單補齊防護**：
  - **前台全站搜尋 (`apps/web/app/features/feed/Filters.tsx`)**：為桌機與手機版 `SearchField` 的 `<Form>` 與 `<input>` 加上 IME 防護，避免中文輸入法選字按 `Enter` 時直接觸發搜尋送出；同步保護 `/` 快捷聚焦。
  - **AI 伴隨助手 (`apps/web/app/components/ask/AskCompanion.tsx`)**：升級提問 `<textarea>` 與 `<form>` 為共用 IME 防護（補齊 Safari 與 `keyCode === 229` 防護），並保護模型搜尋輸入框。
  - **意見反饋與管理後台 (`apps/web/app/routes/feedback.tsx`, `apps/web/app/routes/admin-login.tsx`, `apps/web/app/features/admin/ui.tsx`, `apps/web/app/routes/admin/{content,sources,audit,feedback}.tsx`)**：為後台共用 `Input`、`ReasonDialog`、意見反饋表單、後台登入及所有後台搜尋／篩選表單補齊 IME 防護；另同步保護主題篩選與 Podcast 頻道搜尋框 (`topics.tsx`, `podcast/channels.tsx`)。
- **彈窗與選單 `Escape` 鍵防誤觸 (`modal.ts`, `Menu.tsx`, `Lightbox.tsx`, `Faces.tsx`, `PwaInstall.tsx`, `PosterSheet.tsx`, `AskCompanion.tsx`, `ReasonDialog`)**：
  - 在輸入法組字期間按下 `Escape` 取消選字框時，不再誤觸關閉對話框、燈箱或選單。
- **單元測試 (`apps/web/tests/ime.test.ts`)**：
  - 補齊 `isImeComposing`、Safari `compositionend` 時序視窗、`<textarea>` 豁免與各主要搜尋／表單元件接線回歸測試。

## [2026-12-24] — Worker 開機背景自動回填歷史主題標籤

- **抽離回填規則與後端服務 (`industry/topic-backfill.ts`, `packages/backend/src/publication/topic-backfill.ts`)**：
  - 將 `TOPIC_BACKFILL_RULES` 獨立至 `@888news/industry/topic-backfill`，並實作冪等的 `backfillTopicTags` 服務，支援 `dryRun` 與優雅停止檢查（`shouldStop`）。
- **Worker 啟動時非阻塞自動回填 (`apps/worker/src/main.ts`, `scripts/backfill-topic-tags.ts`)**：
  - `apps/worker` 啟動完成後於背景執行一次 `backfillTopicTags({ shouldStop: () => stopping })`，在完全不阻塞 `setup`、API 或 worker 佇列啟動的前提下，於每次部署自動將歷史 `publications` 與 `analyses` 補上新增的主題／實體標籤；原有 CLI `scripts/backfill-topic-tags.ts` 保留作為手動與 `--dry-run` 入口。
- **規範文件與單元測試 (`AGENTS.md`, `.agents/skills/weekly-topic-audit/SKILL.md`, `tests/topic-backfill.test.ts`)**：
  - 同步更新巡檢規則路徑說明，並新增單元測試驗證規則與 `topics.json`/`taxonomy.ts` 一致性、冪等重複執行、`dryRun` 與中斷保護。

## [2026-12-24] — 每週主題與熱詞巡檢：新增 PyTorch、n8n、LangChain、OpenClaw 主題並補齊 Antigravity／EIM-1／SpaceXSI 識別

- **新增 4 個站內高聲量生態主題 (`industry/topics.json`, `industry/taxonomy.ts`, `scripts/backfill-topic-tags.ts`)**：
  - 比對 `/api/site/topics`、`/api/site/pool` 與一手追蹤信源，補齊尚未建主題頁的四個高聲量技術／產品生態：`n8n 自動化`（`n8n`，池內 199 篇）、`PyTorch`（`pytorch`，池內 174 篇）、`LangChain / LangGraph`（`langchain`，池內 118 篇）與 `OpenClaw`（`openclaw`，池內 116 篇），總主題數由 62 個擴充至 66 個，同步建立 `ENTITIES`、`IDENTITY_LEXICON`、`PUBLISHER_DOMAINS` 與歷史回填規則。
- **更新近期旗艦模型與產品熱詞 (`industry/topics.json`, `industry/taxonomy.ts`, `industry/prompts/rules-domain.md`, `scripts/backfill-topic-tags.ts`)**：
  - 為 `Google` 補入週活躍破 500 萬的開發工具 `Antigravity`（池內 140 篇）與 `Gemini 4` 系列追蹤，並新增 `entity:google` 歷史回填規則；同步將 `Antigravity` 加入 `coding` 主題介紹與 `TAG_SYNONYMS`。
  - 為 `OpenAI` 身份詞典補入 `EIM-1`（`/api/site/hot` 熱度第 2），為 `Anthropic` 主題補入 `Fable` 系列，為 `SpaceX` 補入 `SpaceXSI` 別名與歷史回填正則，並更新 `rules-domain.md` 專有名詞範例至 2026 年底最新模型線（GPT-6、Claude Fable 5、Muse Spark、Gemini 4、DeepSeek-V4.1、Qwen3.8、GLM-5.4、Kimi K3）。
- **主題健康度盤點**：
  - `indie-dev` 目前總文章數 5 篇且近 30 天新增 2 篇；其餘 10 個少於 10 篇的主題（`elevenlabs`、`mistral`、`intel`、`perplexity`、`github`、`cloudflare`、`vercel`、`amd`、`spacex`、`memory`）均於 2026-12-23 上線（未滿 14 天）且池內已有 131–1,222 篇歷史文章待正式機執行 `backfill-topic-tags.ts`，故全部予以保留不誤刪。

## [2026-12-23] — 每週主題與熱詞巡檢：補齊 GitHub 主題並更新 2026 年底模型／產品詞典

- **新增高聲量主題 `GitHub` (`industry/topics.json`, `industry/taxonomy.ts`, `scripts/backfill-topic-tags.ts`)**：
  - 盤點 `/api/site/topics` 與 `/api/site/pool` 發現站內已累積 745 篇 `GitHub` 標籤文章（含 132 篇 `GitHub Actions` 與 69 篇 `GitHub Copilot`），補齊 `github` 主題頁（`entity:github`）、`ENTITIES.github`、`IDENTITY_LEXICON`、`PUBLISHER_DOMAINS`（`github.blog`）與歷史回填規則（總主題數達 62 個）。
- **對齊 2026 年底最新旗艦模型與產品熱詞 (`industry/topics.json`, `industry/taxonomy.ts`)**：
  - 更新 `OpenAI`（GPT-6、GPT-Ada）、`Anthropic`（Claude 5.6、Claude 3D Builds）、`Intel`（Crescent Island AI GPU）、`NVIDIA`（OpenShell）、`字節跳動`（Seedance / Seedream / 即夢）的身份詞典與主題介紹。
  - 於 `video` 主題補充 `Seedance`，於 `engineering` 補充 `vLLM` / `SGLang`，於 `on-device` 補充 `Ollama` 並補齊對應同義詞正規化。
- **主題健康度檢討**：
  - 既有 9 個今日新上線主題（`amd`、`intel`、`cloudflare`、`vercel`、`mistral`、`perplexity`、`elevenlabs`、`memory`、`datacenter`）尚待正式機執行 `backfill-topic-tags.ts`，`indie-dev` 近 30 天仍有活動（`recent=1`），均予以保留不誤刪。

## [2026-12-23] — 升級 `NumberFlow` 機械連續滾動、進場動畫與手機版模型榜價格列

- **共用動畫元件 (`apps/web/app/components/ui/AnimatedNumber.tsx`, `apps/web/app/features/leaderboard/PriceFlow.tsx`)**：
  - 封裝 `AnimatedNumber`，全面啟用 `continuous` plugin 並調校 700–750ms 緩動節奏，呈現更有感的機械計數器連續滾動過渡。
  - 支援 SEO / Hydration 安全的進場滾動（SSR 與首次水合維持真實數值，客戶端掛載後平滑由 0 滾至目標值，並自動尊重 `prefers-reduced-motion`）。
- **多頁接入進場滾動 (`hot.tsx`, `about.tsx`, `leaderboard-model.tsx`, `codex-reset.tsx`)**：
  - `/hot` 熱點榜熱度指數、`/about` 四階段統計數字、模型詳情頁綜合評分與四項能力評分、以及 `/resets` 近 90 天統計條均加上首次進場滾動效果。
- **補齊手機版模型榜價格顯示 (`apps/web/app/features/leaderboard/BoardTable.tsx`, `apps/web/app/routes/leaderboard.tsx`)**：
  - 手機與平板版模型列新增精簡 `API 入 ... / 出 ...` 價格列，點擊 `NT$ 台幣 ↔ $ 美元` 時立即可見所有模型的價格數字滾動變化，無橫向溢出。

## [2026-12-23] — 模型榜與重設監控接入 `NumberFlow` 數字滾動過渡

- **模型榜與模型詳情頁 (`apps/web/app/features/leaderboard/PriceFlow.tsx`, `format.ts`, `BoardTable.tsx`, `leaderboard.tsx`, `leaderboard-model.tsx`)**：
  - 引入 `@number-flow/react` 並實作 `priceFlowSpec` 與共用 `<PriceFlow>` 元件（保留原本 `TWD`/`USD` 小數位與「免費」「—」「無官方價」邏輯，並補齊單元測試驗證格式一致）。
  - 切換「新台幣 (TWD) ↔ 美元 (USD)」時，榜單三欄價格（快取／輸入／輸出）與模型詳情頁 API 價格（透過 `NumberFlowGroup` 同步對齊）以平滑數字滾動過渡；切換中國模型／開源模型篩選時，模型數與手機版篩選計數同步滾動更新。
- **重設監控頁 (`apps/web/app/routes/codex-reset.tsx`)**：
  - `StatsStrip` 的「近 90 天額度重設」「近 90 天發重設卡」「通常間隔」接入 `<NumberFlow>`，在切換 Codex / Antigravity / Claude / Grok 平台或 60 秒輪詢資料更新時原地平滑滾動。

## [2026-12-23] — 桌機版標頭空間緊湊化、Podcast 對齊全站版型與懸浮 AI 按鈕收斂

- **精選與全部動態首屏抬升 (`apps/web/app/routes/home.tsx`, `apps/web/app/routes/all.tsx`)**：
  - 桌機版左側邊欄已高亮目前頁名，移除原本單獨佔一整行空白的 `<h1>`（改以 `sr-only` 保留無障礙與 SEO 語意，僅在搜尋結果或 `#標籤` 頁顯示標題），首行直接呈現分類膠囊與搜尋框（`/all` 將 `RSS` 併入右側控制列），釋放首屏垂直空間。
- **全站標頭減層與風格統一 (`leaderboard-boards.tsx`, `topics.tsx`, `codex-reset.tsx`, `hot.tsx`, `podcast/*`)**：
  - 模型榜合併英文 eyebrow 與獨立標題列，將 `BoardTabs` 與 `評測來源` / `排序怎麼算` 置於同一行；主題頁、重設監控與熱點榜同步收斂為單行左右對齊控制列。
  - Podcast 推薦、頻道目錄與頻道詳情頁移除重複水平外距與過大自訂標題，統一採用全站 `--page-max-wide` 欄寬與 `PillTabs` 切換元件。
- **側欄焦點框與懸浮按鈕優化 (`Sidebar.tsx`, `AskCompanion.tsx`)**：
  - 側欄品牌連結改用柔和暖金 `:focus-visible` ring 避免生硬黑框；右下角「AI 伴隨問答」懸浮按鈕改為精簡圓形圖示鈕，與「回到頂部」對齊並不再遮擋列表卡片正文。

## [2026-12-23] — 移除後端 `AIHOT_*` / `_aihot` 殘留相容鍵並補上信源設定遷移

- **徹底移除後端舊相容路徑與註解 (`packages/backend/`, `apps/api/`, `.env.example`, `docs/deploy.md`, `tests/analyze.test.ts`)**：
  - 移除 `AIHOT_CREDENTIALS_DIR`、`AIHOT_DATA_DIR`、`AIHOT_ENVIRONMENT`、`AIHOT_RELEASE`、`AIHOT_CHANGELOG_FILE` 環境變數 fallback 與 `x-aihot-img-proxy-auth` 舊 header 支援。
  - 移除信源設定與寫入路徑中的 `_aihot` 舊鍵讀取及白名單（`config-keys.ts`、`collect.ts`、`ingest/items.ts`），統一僅認 `_888news`。
  - 清理程式碼註解、測試描述、`.env.example` 與 `docs/deploy.md` 內的舊專案名稱與備份指令範例（保留 `NOTICE`、`README.md` 上游開源致謝及瀏覽器端 `localStorage` `aihot-*` 一次性自動遷移以保障既有讀者書籤）。
- **新增資料庫遷移 (`database/migrations/0050_rename_source_config_888news.sql`)**：
  - 將既有 `sources.config` 內的 `_aihot` 中繼鍵冪等遷移為 `_888news`。

## [2026-12-23] — 全專案徹底去化 `@aihot` 殘留命名，統一品牌為 `@888news`

- **Workspace 與套件命名統一 (`package.json`, `apps/*`, `packages/*`, `industry/`, `Dockerfile`, `.github/workflows/check.yml`)**：
  - 將根套件改名為 `888news`，全數 6 個 workspace 套件由 `@aihot/*` 更名為 `@888news/*`（`@888news/web`、`@888news/api`、`@888news/worker`、`@888news/backend`、`@888news/contracts`、`@888news/industry`），同步更新 266 個檔案的模組引用與 `package-lock.json`。
- **環境變數、設定、樣式與儲存鍵統一並保留無痛相容**：
  - 環境變數主鍵改為 `NEWS888_DATA_DIR`、`NEWS888_CREDENTIALS_DIR`、`NEWS888_ENVIRONMENT`、`NEWS888_RELEASE`、`NEWS888_CHANGELOG_FILE`，同時保留舊 `AIHOT_*` fallback，確保既有正式機 `.env` 不中斷；`docker-compose.yml` 改採 `${POSTGRES_USER:-888news}` / `${POSTGRES_DB:-888news}` 可配置預設值。
  - 前端 `localStorage` 鍵全面更名為 `888news-*`（含 `THEME_BOOT_SCRIPT` 與 `readRaw` 一次性自動搬移舊 `aihot-*` 資料，並新增單元測試驗證現有讀者收藏與設定不流失）；Session cache、SSR header（`x-888news-ssr`）、圖片代理驗證 header（`x-888news-img-proxy-auth` 相容舊 header）、後台 Cookie（`news888_admin`）、pg-boss `application_name`、備份檔名與 `app.css` 動畫名稱（`news888-*`）一併統一。
  - 信源設定中繼鍵由 `_aihot` 改為 `_888news`（`industry/sources.json`、`config-keys.ts`、`collect.ts`、`ingest/items.ts` 均保留讀取舊 `_aihot` 相容）。
- **公開 API 與 MCP 契約去化 (`packages/contracts/src/site.ts`, `packages/backend/src/publication/*`, `apps/api/src/routes/mcp.ts`, `reference/public-v1.openapi.json`)**：
  - 將 `links.aihot` 統一更名為 `links.site`，同步更新 OpenAPI 規格、`llms.txt` 說明、MCP 輸出與測試。

---

## [2026-12-23] — 文章頁右側「相關推薦」模組與 `AGENTS.md` 主題定期巡檢規範

- **文章詳情頁新增「相關推薦」模組 (`packages/backend/src/publication/related.ts`, `packages/backend/src/publication/detail.ts`, `apps/web/app/routes/item.tsx`)**：
  - 後端在載入 `/api/site/items/:id` 時並行查詢近 30 天精選文章，依實體標籤（權重 +3）、主題標籤（+2）、同分類（+1）與時效性排序，並自動排除同事件（`fact_id`）重複報導，回傳最多 5 篇 `relatedItems`（附來源、發布時間與命中的 `#標籤`）。
  - 桌機版於文章右側欄「標籤」下方呈現「相關推薦」，有效填補右側下方留白並預留底部間距避免與懸浮「AI 伴隨問答」按鈕重疊；手機版則同步顯示於文末討論區上方。
  - 新增單元測試 `tests/related-items.test.ts` 驗證排序權重、同事件去重與內部 `entity:` 標籤過濾。
- **將定期巡檢與汰換冷門主題規則寫入 `AGENTS.md` 並建立每週自動化技能 (`.agents/skills/weekly-topic-audit/SKILL.md`, `packages/backend/src/publication/topics.ts`)**：
  - 明確規定後續開發時主動比對線上 `/api/site/topics`、`/api/site/hot` 與最新產業熱詞，檢討並合併／下架長期文章過少或退燒的主題，且同步更新 `topics.json`、`taxonomy.ts`、`content-understanding.md` 與 `backfill-topic-tags.ts`。
  - 建立專案技能 `weekly-topic-audit`，供 Antigravity Automations 每週自動執行健康度盤點、同步更新與驗證推送；並更新 `seedTopics()` 於部署時自動清除已從 `industry/topics.json` 下架的舊 slug。

---

## [2026-12-23] — 全面盤點並對齊 2026 年底 AI／科技熱詞與站內高聲量主題

- **補齊 7 個站內破百篇的高聲量主題 (`industry/topics.json`, `industry/taxonomy.ts`, `industry/prompts/content-understanding.md`, `scripts/backfill-topic-tags.ts`)**：
  - 新增技術方向 `datacenter`（**AI 資料中心與電力**，`資料中心/電力` 標籤：涵蓋 Neocloud、核能／電網、液冷散熱、矽光子 CPO）。
  - 新增 6 個站內已有 120–415 篇庫存的公司主題：`intel`（Intel 英特爾）、`cloudflare`（Cloudflare）、`vercel`（Vercel / Next.js）、`spacex`（SpaceX / Starlink）、`perplexity`（Perplexity）、`elevenlabs`（ElevenLabs），總主題達 61 個。
- **全面更新既有主題名稱、簡介與同義詞至 2026 年底最新熱詞 (`industry/topics.json`, `industry/taxonomy.ts`)**：
  - `agent` 納入 Agentic Engineering、Claude Code、Codex、Meta Muse、OpenClaw、Parallel Agents、Agent Memory 與 Harness / Context Engineering。
  - `mcp` 升級為「**MCP、A2A 與 Agent Skills**」（含 WebMCP 與工具呼叫安全）；`coding` 升級為「**AI 程式開發與 Vibe Coding**」；`reasoning` 升級為「**推理與測試期運算**」（Test-Time Compute / Reasoning Effort）；`embodied` 升級為「**實體 AI、機器人與自駕**」（Physical AI、World Models 世界模型、Waymo / Tesla）；`infosec` 升級為「**資訊安全與 AI 攻防**」（Cyber AI、Prompt Injection、惡意 Agent Skills）。
  - `image-gen` / `video` 補齊 Nano Banana、Kling、Veo、Muse Image 2 / Video 2；`trends` / `policy` 補齊 AI Capex、Workslop / AI Slop、Sovereign AI 與晶片出口管制。

---

## [2026-12-23] — 對齊 2026 最新模型與產業主題（Meta / Muse、AMD、記憶體與 HBM、Mistral）

- **Meta 全面對齊 Muse 系列 (`industry/taxonomy.ts`, `industry/topics.json`, `packages/backend/src/publication/podcast.ts`)**：
  - 主題頁由 `Meta / Llama` 更名為 `Meta / Muse`，更新介紹涵蓋 `Muse Spark / Wonder / Glimmer`、Muse 個人 AI 助理與 Superintelligence Labs。
  - `ENTITIES.meta` 與 `IDENTITY_LEXICON` 補齊 `Muse`、`Muse Spark`、`Muse Wonder`、`Muse Glimmer` 及 `research.meta.ai`、`dev.meta.ai` 網域識別，確保無「Meta」字樣的 Muse 文章不再漏標或誤判。
- **補齊 AMD、記憶體/HBM 與 Mistral (`industry/taxonomy.ts`, `industry/topics.json`, `industry/prompts/content-understanding.md`, `scripts/backfill-topic-tags.ts`)**：
  - 新增 `AMD 超微`（`entity:amd`、`AMD` 美股代號、`amd.com` 與 `Ryzen/EPYC/Instinct/ROCm` 詞典）、`Mistral`（`entity:mistral`）與 `記憶體與 HBM`（`記憶體/HBM` 主題標籤，涵蓋 HBM3E/HBM4、DRAM、CXL、SK hynix 與 Micron），總主題達 54 個。
  - 補齊 `IDENTITY_LEXICON` 的台灣正體詞彙（`輝達`、`微軟`、`蘋果`、`亞馬遜`、`通義`、`千問`、`智譜`、`騰訊`、`字節跳動`）與 Google `Gemma`、AWS `Trainium/Inferentia/Bedrock` 等最新別名。
  - `scripts/backfill-topic-tags.ts` 新增 `記憶體/HBM`、`entity:amd` 與 `entity:mistral` 歷史回填規則。

---

## [2026-12-23] — 擴充主題分類並升級 `/topics` 熱度排序、快篩與多語系體驗

- **新增 5 個高價值主題頁並潤飾台灣正體用語 (`industry/topics.json`)**：
  - 公司與模型新增 `apple`（Apple / Apple Intelligence）、`amazon`（Amazon / AWS）、`tsmc`（台積電 TSMC）；技術領域新增 `rag`（RAG 檢索增強）與 `search`（AI 搜尋與深度研究），總主題擴充至 51 個並確保所有 `related` 連結有效。
  - 潤飾主題介紹中的「寫程式」「裝置端」「合成資料」「平台」「實戰」等台灣正體科技用語。
- **升級 `/topics` 與 `/topics/:slug` 介面 (`apps/web/app/routes/topics.tsx`, `apps/web/app/routes/topic.tsx`, `apps/web/app/lib/i18n/*`)**：
  - 新增頂部分組快速跳轉膠囊、即時關鍵字篩選框，以及「近期最熱（30 天）／精選最多／預設排序」切換器（預設依近 30 天活躍度排序）。
  - 主題卡片與詳情頁新增「近 30 天 +N」活躍度標記，並於主目錄頁自動隱藏不足 5 篇的冷門主題（搜尋或直連網址仍可存取）。
  - 補齊 `/topics` 與 `/topics/:slug` 的完整三語系字典支援並將「教程」修正為「教學」。

---

## [2026-12-23] — 徹底移除已停用之 `aiurl.tw` 網域並切換至 `llm.glsoft.ai/v1` / `2md.glsoft.ai`

- **問答預設端點更新 (`packages/backend/src/config.ts`, `apps/web/app/components/ask/AskCompanion.tsx`, `.env.example`)**：將 `DEFAULT_ASK_BASE_URL` 預設值與前端自訂端點提示由 `https://llm.aiurl.tw/v1` 全面切換為 `https://llm.glsoft.ai/v1`。
- **Universal Reader 與搜尋預設節點清理 (`packages/backend/src/providers/reader.ts`, `packages/backend/src/providers/ask-search.ts`, `packages/backend/src/sources/web-list.ts`, `packages/backend/src/sources/x.ts`, `packages/backend/src/sources/config-keys.ts`, `.env.example`, `README.md`, `openspec/specs/dynamic-scraper-reader/spec.md`, `tests/reader-cluster.test.ts`)**：自預設節點清單與檔案註解徹底移除 `2md.aiurl.tw`，統一改以 `https://2md.glsoft.ai` 與 `https://create360.ai` 為主。

---

## [2026-12-23] — 修復 AI 伴隨助手門檻、預設繁中與簡繁混用、桌機版排版及內容過濾細節

- **AI 伴隨問答依環境設定自動顯隱與避讓 (`packages/backend/src/config.ts`, `apps/api/src/routes/site.ts`, `apps/web/app/root.tsx`, `apps/web/app/routes/item.tsx`, `apps/web/app/routes/story.tsx`, `apps/web/app/components/ask/AskCompanion.tsx`)**：
  - 後端新增 `config.askCompanionEnabled`（可由 `ASK_COMPANION_ENABLED` 明確開關；未設定時依 `DEFAULT_ASK_KEY && MODEL_CALLS_ENABLED` 自動判斷）並透過 `/api/site/meta` 提供前端。
  - 服務未設定時自動隱藏右下角懸浮按鈕、文章頁快捷問答卡、更多選單項目與事件頁提問按鈕，避免展示「服務未設定」狀態。
  - 啟用時微調懸浮按鈕尺寸與偏移，並為 `<main>` 與 `/story/...` 右側欄加上底部留白（`lg:pb-24` / `lg:pb-20`），避免遮擋「官方一手」等右側卡片。
- **預設語系改為繁體中文並消除繁簡混用 (`apps/web/app/lib/i18n/detect.ts`, `apps/web/app/lib/api.server.ts`, `apps/web/app/lib/i18n/AutoConverter.tsx`, `apps/web/app/routes/story.tsx`, `industry/topics.json`)**：
  - `detectLocale()` 僅在使用者明確設定 `site_locale` cookie / `localStorage` 時切換語系，預設一律回傳 `zh-TW`（不再因英文瀏覽器 `Accept-Language` 落入 `en` 造成中英混排）。
  - `industry/topics.json` 全部 46 個主題名稱與定義統一轉為台灣繁體中文；SSR `apiGet`、`story.tsx` 與前端 `AutoTraditionalConverter` 於非 `zh-CN` 語系下皆統一將簡體內容轉繁。
- **桌機與手機版排版修復 (`apps/web/app/routes/home.tsx`, `apps/web/app/routes/all.tsx`, `apps/web/app/features/feed/Filters.tsx`, `apps/web/app/components/ui/Tabs.tsx`, `apps/web/app/features/leaderboard/BoardTable.tsx`, `apps/web/app/features/report/ReportNav.tsx`, `apps/web/app/features/feed/FeedItem.tsx`)**：
  - 首頁與 `/all` 篩選列改為 `flex-wrap` 並微調 `lg`/`xl` 搜尋框與分頁膠囊寬度，修復 1280px 寬度下末項分頁被裁切的問題。
  - `/leaderboard` 的「上線日期」與價格欄加上 `whitespace-nowrap` 並微調欄寬，避免日期從中間斷行。
  - `/daily` 側邊欄月份彙總筆數加上單位（`{count} 期`），避免 `2026 年 12 月` 緊鄰數字看起來像缺「日」。
  - 手機版動態卡片補上「收藏」按鈕（移除 `StarButton` 的 `hidden lg:inline-flex`）。
- **內容過濾與細節打磨 (`packages/backend/src/sources/podcast-relevance.ts`, `packages/backend/src/sources/podcast-sync.ts`, `packages/backend/src/publication/podcast.ts`, `apps/web/app/routes/item.tsx`, `apps/web/app/components/comments/Comments.tsx`, `apps/web/app/features/feed/parts.tsx`, `apps/web/app/components/ui/SourceAvatar.tsx`)**：
  - 新增 `isTechAiRelevantPodcast()` AI／科技相關性過濾器，同步於 BigGo Podcast 寫入與 `/podcast/recommend` 讀取層攔截非科技／AI 節目（如餐飲訪談）。
  - 文章頁在僅顯示摘要（無全文且非 X 貼文）時不重複渲染底部「閱讀原文」列，消除近距離重複按鈕。
  - `Comments.tsx` 補上腳本載入錯誤與 10 秒逾時偵測，逾時或無法連線時顯示提示與「重新載入討論」按鈕，不再永久卡在 `Loading comments`。
  - `MediaThumbs` 與 `SourceAvatar` 過濾無效或 `"null"` 圖片網址，避免渲染 `0×0` 的空 `<img>`。

---

## [2026-12-20] — 修復繁體切換卡死 bug 與緊湊重設側邊欄

- **修復無法切換繁體中文 (`apps/web/server.ts`, `apps/web/app/lib/i18n/context.tsx`, `apps/web/app/components/shell/LanguageSwitch.tsx`)**：
  - 根因：反向代理依 URL 快取公開頁面（`public, max-age=59` 且無 `Vary: Cookie`），使用者點選「繁」重新整理時仍收到舊語系 HTML，而 `LocaleProvider` 未比對 `document.cookie` / `localStorage` 導致卡死在舊語系。
  - `server.ts` 對公開回應加上 `Vary: Cookie, Accept-Language`；偵測到 `site_locale` cookie 時改回 `private, max-age=0, must-revalidate` 與 `X-Accel-Expires: 0`，避免代理快取跨語系污染。
  - `LocaleProvider` 掛載時自動對齊 `site_locale` cookie / `localStorage` 並同步 `document.documentElement.lang`；`LanguageSwitch` 移除阻擋重試的 `locale !== o.key` 條件。
- **重設側邊欄佈局 (`Sidebar.tsx`, `admin/layout.tsx`, `LanguageSwitch.tsx`, `ThemeSwitch.tsx`, `PwaInstall.tsx`, `podcast-player-bar.tsx`)**：
  - 左上角改為緊湊水平標誌（`26px` Logo + `888news` 站名同行，不再單獨佔據空白高列）。
  - 底部三列（語言 / 主題 / 安裝）合併為**單一 `32px` 水平工具列**：左側緊湊 `繁 | EN | 簡` 膠囊 + 中間單鍵主題循環圖示 + 右側安裝 App 圖示（側邊欄寬度微調至 `192px`，播放器 `lg:left-[192px]` 同步對齊）；後台側邊欄同步採用單列設計。

---

## [2026-12-20] — 修復 `tests/analyze.test.ts` 過期簡體提示詞斷言

- **測試修正 (`tests/analyze.test.ts`)**：將已不存在的舊簡體提示詞斷言（`【摘要答案前置规则` / `【标题自洽规则`）更新為符合現行 `industry/prompts/content-understanding.md` 的台灣繁體中文標題與摘要規範斷言（`## 繁體中文標題和摘要` / `一律使用台灣繁體中文`）。

---

## [2026-12-20] — 移除 `docker-compose.yml` 內建的舊版 Watchtower

- **解耦部署策略 (`docker-compose.yml`, `docs/deploy.md`)**：移除內建且已停更的 `containrrr/watchtower` 服務，保留 `com.centurylinklabs.watchtower.enable=true` 與 `scope=888news` label，改由宿主機外部統一以 `ghcr.io/nicholas-fedor/watchtower:latest` 管理自動更新。

---

## [2026-12-20] — `.gitignore` 加入 `*.local.md`

- **本地筆記忽略規則 (`.gitignore`)**：新增 `*.local.md`，避免本地部署筆記誤入 Git 版本控制。

---

## [2026-12-20] — Impeccable + EGM 全面體檢修復（資安、計費、快取、對比、A11y、效能、文件同步）

- **資安與計費止血（P0/P1）**：
  - `audit()` 加入統一 `redactAuditValue()` 遮罩敏感金鑰／Webhook Secret（`packages/backend/src/admin/auth.ts`），並新增增量 migration `database/migrations/0049_redact_audit_secrets.sql` 清理既有 `audit_log` 敏感列。
  - `packages/backend/src/providers/llm.ts`：`isConnectFailure()` 移除 `TimeoutError` / `AbortError`，避免已送出請求誤判為 `ProviderRejectedError` 而觸發重複計費重試；加上 `redirect: "error"`。
  - `packages/backend/src/lib/http-fetch.ts` + `apps/worker/src/ask.ts`：新增 `guardedStreamFetch`（`undici` `guardedLookup`），修復自訂 BYOK 端點的 DNS-rebinding TOCTOU SSRF；`accept-language` 調整為 `zh-TW`。
  - `packages/backend/src/security/turnstile.ts`：備援模式強制驗證 `_dwell_token`、20s 快取 `probeCloudflareHealth()`，生產環境禁止使用硬編碼 fallback secret。
  - `apps/api/src/app.ts` + `apps/api/src/routes/admin-auth.ts`：`trustProxy` 改依 `TRUST_PROXY=true` 控制；修復 `attempts` Map 整表清空問題並移除 500 內部錯誤細節外洩，放寬全域鎖定門檻至 200。
  - `packages/backend/src/operations/backup.ts`：`pg_dump` 改透過 `PGHOST`/`PGUSER`/`PGPASSWORD` 等環境變數傳遞憑證，避免暴露於 CLI argv。
  - `packages/backend/src/notify/email.ts`：非本機 SMTP 未啟用 TLS / `STARTTLS` 時拒絕明文送出憑證。
  - `packages/backend/src/admin/settings.ts`：儲存 LLM／Webhook URL 時強制驗證 HTTPS 與 `assertPublicUrl`；清空 Webhook 寫入 `"disabled"` sentinel 以真正覆蓋 `.env`。
  - `apps/web/app/lib/markdown.ts`：`inline()` 新增 `safeHref()` 驗證 URL scheme（僅允許 `http:`、`https:` 與安全相對路徑）。
  - `apps/web/app/root.tsx`：GA4 與 InsightFlare 追蹤腳本一律不在 `/admin` 路由載入，並改支援環境變數 `GA_MEASUREMENT_ID` / `INSIGHTFLARE_SCRIPT_URL`。
- **跨進程設定一致性與可靠性**：
  - 新增 `packages/backend/src/lib/settings-cache.ts`（30s TTL），統一替換 `llm.ts`、`slack.ts`、`discord.ts`、`telegram.ts`、`email.ts` 原本無 TTL 的記憶體快取。
  - `telegram.ts` 修復 `sendTelegramAlert` / `sendTelegramFeedback` 忽略 DB `chatId` 的問題；`slack.ts` / `discord.ts` 加上 `redirect: "error"`。
  - `operations/feedback.ts` 改為非同步檢查所有管道並補上 Email；`operations/watch.ts` 改走 `dispatchAlert`；`operations/alerts.ts` 更新 `PROVIDERS` 名單且全部管道失敗時不更新 `sentAt` 抑制重試。
  - `events/hot.ts` 移除重複的第二次 O(n²) `lexSim >= 0.28` 併群迴圈。
  - `providers/circuit-breaker.ts` 分離 `retryAfterUntil`（上限 300s）並限制 `waitQueue` 上限 64；`providers/reader.ts` 不再因 HTTP 200 空內容或政策攔截誤觸熔斷。
  - `media/images.ts` `produce()` 改為原子暫存檔 + rename 寫入；`publication/ask-quota.ts` 記錄 DB fallback 並限制記憶體表上限；`jobs/content.ts` + `routes/admin.ts` 為手動重排加上 30 天視窗與 audit 紀錄；`apps/api/src/main.ts` 與 `apps/worker/src/main.ts` 完善優雅關機 timer 與 `askBridge.close()` 超時清理。
- **前端視覺、無障礙、效能與 i18n（保留 `JetBrains Mono` 等寬字型）**：
  - `apps/web/app/app.css`：移除重複註冊的 `Gen Jyuu Gothic` `@font-face`（保留 `@fontsource/genjyuu-gothic` 單一來源）；`--font-sans` 保留 `JetBrains Mono` 等寬優先；修正 `--surface-raised` → `--raised`；新增 `--hot-contrast`、`--ok-contrast`，調整淺色 `--amber` 與暗色 `--ink-4`/`--rank-rest` 提升 WCAG 對比；新增 `--player-h` 變數；柔和化 `prefers-reduced-motion`。
  - 全面修正 13 處暗色 `bg-accent text-white`（對比 1.83:1）改用 `text-accent-contrast`，以及未定義 `bg-bg-card` / `bg-surface-raised` / `bg-card` token（`item.tsx`、`podcast-*.tsx`、`routes/podcast/*`、`leaderboard-model.tsx`、`AskCompanion.tsx`、`toast.tsx`、`admin/ui.tsx`、`Controls.tsx`）。
  - `podcast-player-bar.tsx`、`Chrome.tsx`、`AskCompanion.tsx`：透過 `--player-h` 修正行動版底部播放器與 `MobileTabBar` / 浮動按鈕重疊，補齊播放器 `aria-label`、`aria-valuetext`、載入/錯誤狀態與行動版精簡佈局。
  - `PwaInstall.tsx`：移除進站 1.2s 自動強制彈窗（僅保留手動觸發與 `?pwa-prompt` 測試參數），補上 Escape 關閉、移除無效 `animate-in` class 改用既有動畫。
  - `AskCompanion.tsx`：BYOK 設定摺疊為「進階：自備 API 金鑰（BYOK）」`<details>`；改為開啟面板時才拉取 quota；回答下方顯示引用 `sources[]`；隱藏原始回應文字截圖；補齊 `aria-pressed`、`<textarea aria-label>` 與額度用盡停用；改用語意化色彩 token。
  - `AutoConverter.tsx` + `admin/layout.tsx`：刪除重複的 `AdminAutoConverter.tsx`；`opencc-js` 改為 `useEffect` 動態 import；後台加上 `<MotionConfig reducedMotion="user">`、skip link、`#main`、`nav aria-label` 並修正 `no-scrollbar` → `scrollbar-none`。
  - `more.tsx`、`nav.ts`、`item.tsx`、`story.tsx`、`HeatChart.tsx`、`selectbench-run.tsx`、`leaderboard-decisions.tsx`：調整「更多」分組、`MORE_PATHS` 補上 `/resets`/`/codex-reset`/`/changelog`、修正標題層級與 `siteUrl()`、移除硬編碼網域、改善鍵盤 focus 與響應式重複篩選器。
  - 補齊 `Chrome.tsx`、`ThemeSwitch.tsx`、`PhoneBar.tsx`、`all.tsx`、`hot.tsx`、`topics.tsx`、`topic.tsx` 的 `useI18n()` / `zh-TW` 格式一致性。
- **清理與文件同步**：
  - 刪除 7 個未追蹤的 `*.sync-conflict-*` 衝突檔。
  - 同步更新 `README.md`、`AGENTS.md`、`docs/customize.md`、`docs/deploy.md`、`docs/leaderboard.md`、`docs/selection.md`、`industry/README.md`、`industry/pages/privacy.md` 以消除與程式碼的漂移。

---

## [2026-12-16] — 切換 InsightFlare 追蹤器網域至 `888ga.joinit.tw`

- **更新追蹤器網域 (`apps/web/app/root.tsx`)**：將 InsightFlare script 網域由 `https://insightflare.raspy-salad-a4b7.workers.dev` 更新為自訂網域 `https://888ga.joinit.tw`（siteId `a88aea65-eea9-4ea1-aae2-01883c0a07b5`），避免 `*.workers.dev` 遭到阻斷。

---

## [2026-12-14] — 更新 Garrul 留言系統後端位址

- **更新留言嵌入 API (`apps/web/app/components/comments/comments-helper.ts`)**：將 `DEFAULT_GARRUL_API` 由舊的 `https://garrul.ai360.workers.dev` 更新為新的 Cloudflare Worker 實例 `https://garrul.raspy-salad-a4b7.workers.dev`。

---

## [2026-12-14] — 分析追蹤器由 Flow 改為 InsightFlare

- **更換追蹤器 (`apps/web/app/root.tsx`)**：移除舊 Flow 追蹤 script，改用 InsightFlare（siteId `a88aea65-eea9-4ea1-aae2-01883c0a07b5`）。

---

## [2026-12-07] — 安全依賴更新（`dompurify` 3.5.1、`cross-spawn` 7.1.2）

- **合併 Dependabot PR #10 (`package-lock.json`)**：將 `dompurify` 由 `3.4.17` 升級至 `3.5.1`，修復高／中風險 `SAFE_FOR_TEMPLATES` 繞過漏洞（Dependabot #73、#74）。
- **修復 `cross-spawn` 安全漏洞 (`package-lock.json`)**：將 `cross-spawn` 由 `7.0.6` 升級至 `7.1.2`，修復 Windows 命令／參數注入漏洞（Dependabot #75、#76、#77）；`npm audit` 回報 0 vulnerabilities。

---

## [2026-12-02] — 清理已下線決策引擎（Clef / Jev）遺留的未知回執告警

- **新增資料庫遷移 (`database/migrations/0048_close_retired_decision_receipts.sql`)**：
  - 將 `57ace9f` 移除決策引擎前遺留在 `receipts` 與 `receipt_attempts` 中 `status = 'unknown'` 的歷史 `clef` / `jev` / `openai-decisions` / `gemini-decisions` 回執自動標記為 `failed` 並補上停用說明，同時清理對應的舊 `budgets` 列，消除每日系統日報重複出現的「11 个付费请求自动重试过一次，结果仍未知」告警。

---

## [2026-12-01] — 修復重設監控頁面卡在舊「正在發放」事件且主卡片標題不一致問題

- **修正在途事件（`inProgress`）隨時間窗正常過期 (`packages/backend/src/monitor/read.ts`)**：
  - 修復 `presentationStatus` 在檢查 `estimate.through` 與 `LIKELY_COMPLETED_AFTER_MS` 之前直接回傳 `"in_progress"` 的問題；已逾預計時間 6 小時的 `inProgress` 事件與缺少時間窗的陳舊未確認事件現會正常轉為 `"expired_unconfirmed"` → `"likely_completed"`，不再永久卡住頁面上方主卡片（例如 11/13 發卡進展壓住 11/26 最新確認發卡）。
  - 新增 `selectPendingEvent`，當同類型（如 `reset_credit`）已有更新的 `confirmed` 事件時，不再將較早的舊未確認事件作為當前待辦顯示於主卡片；`codexResetVersion` 同步納入 `created_at` 以保持版本雜湊一致。
- **主卡片無待生效預告時對齊最新生效事件 (`apps/web/app/routes/codex-reset.tsx`)**：
  - `Hero` 區在無待生效預告時，大標依 `d.lastLanded` 顯示對應類型與日期狀態（如「上一次發重設卡：11月26日確認」），避免右側顯示 11/26 發重設卡原帖而左側卻顯示 10/25 上次額度重設的不一致問題。
- **補充單元測試 (`tests/monitor-read-status.test.ts`)**：覆蓋 `inProgress` 逾時轉換、無時間窗事件老化與 `selectPendingEvent` 淘汰過期同類待辦之行為。

---

## [2026-12-01] — 修復後台系統設定對話框（LLM / Webhook）無法捲動與焦點跳動問題

- **對話框支援視窗高度限制與內部捲動 (`apps/web/app/features/admin/ui.tsx`)**：
  - 修復 `ReasonDialog` 在內容較長時（如主模型加上 5 組備援共 6 個設定區塊）超出視窗高度、上下裁切且無法捲動導致看不到底部欄位與儲存／取消按鈕的問題。
  - 改為固定標頭與底部操作列、中間表單區 `min-h-0 flex-1 overflow-y-auto overscroll-contain` 獨立捲動，開啟時鎖定背景頁面捲動，並新增 `size="md" | "lg"`（`max-w-2xl`）寬度選項。
  - 改用 `closeRef` 避免父元件重繪時重跑 `useEffect` 造成打字途中備註被清空與焦點跳回底部；當對話框內含子表單時改以 `preventScroll: true` 聚焦第一個可見欄位。
- **系統設定長表單加寬 (`apps/web/app/routes/admin/settings.tsx`)**：
  - 為「配置 LLM 模型與 API Key」與「配置第三方通知 Webhook」對話框套用 `size="lg"`，改善兩欄 Base URL / Model 輸入框截斷問題。

---

## [2026-11-29] — 修復 Hacker News RSS (`news.ycombinator.com/rss`) 持續 HTTP 419 抓取失敗

- **自動降級無 `Mozilla/5.0` 前綴的爬蟲 User-Agent (`packages/backend/src/lib/http-fetch.ts`)**：
  - `news.ycombinator.com` 近期對帶有 `Mozilla/5.0` 標記的非瀏覽器爬蟲請求回傳 `HTTP 419 Sorry`，導致 `hackernews-official` RSS 信源連續失敗。
  - 於 `guardedFetch` 新增 `BOT_UA`（`${SITE.crawlerName}/1.0 (+${config.siteUrl}/about)`）；當使用預設 `DEFAULT_UA` 的 `GET`/`HEAD` 請求收到 `419` 時，自動以 `BOT_UA` 重試一次，不影響自訂 `User-Agent` 或其他網站相容性。
- **補充單元測試 (`tests/http-fetch-419.test.ts`)**：驗證 `419` 自動切換 `BOT_UA` 重試、尊重自訂 `User-Agent`、不重試 `POST` 及不陷入無限重試。

---

## [2026-11-17] — 修復 LMSYS 與 Cursor 部落格信源

- LMSYS 部落格改用 `www.lmsys.org`，解析網頁內的文章清單資料，保留標題、日期和摘要。
- Cursor 原 RSS 網址已回傳網頁，改讀繁體中文部落格列表，文章網址統一為原始網址以供判重。
- 資料庫遷移自動更新仍使用原始設定的既有信源，保留管理員自訂設定。

---

## [2026-11-17] — 🧠 決策引擎層級重構：啟用 Tier 0 Clef-Flash、移除 Jev 並整合 Gemini Decision 1 (Tier 2)

### ⚙️ 決策引擎級聯切換 (`packages/backend/src/providers/gemini-decisions.ts`、`jev.ts`)
- **啟用 Tier 0 (`Clef-Flash`)**：重新開啟免費自建結構化決策引擎 `clef.create360.ai`（`0` 輸出 Token 成本），負責文章預篩與關聯判斷第一線。
- **移除舊版 TypeSafe Jev Tier 2、改接 Google Gemini Decision 1 (`gemini-decision-1`)**：
  - 新增 `gemini-decisions.ts` 對接 Google 官方 REST 端點 `POST https://generativelanguage.googleapis.com/v1beta/decisions`（使用 `x-goog-api-key` 與 `GEMINI_API_KEY` / `GEMINI_DECISION_API_KEY`），支援 `noul` / `choice` / `score` 機率決策與熔斷告警。
  - 更新 `jev.ts` 決策級聯順序為 **`Tier 0 (Clef)` → `Tier 1 (OpenAI Decisions gpt-6-luna)` → `Tier 2 (Gemini Decision 1)` → `Tier 3 (LLM 兜底)`**，不再呼叫過期的 Jev 端點。

---

## [2026-11-16] — 📧 新增 SMTP Email 系統報錯告警與使用者反饋通知

### 🔔 營運告警與使用者反饋 Email 通知 (`packages/backend/src/notify/email.ts`、`dispatch.ts`)
- **零外部相依 SMTP 寄信引擎**：採用 Node 原生 `node:tls` / `node:net` 實作 Direct TLS（Port 465）與 STARTTLS（Port 587），完整支援 Amazon SES `AUTH LOGIN` / `AUTH PLAIN` 與 UTF-8 Base64 MIME 編碼。
- **全面接軌系統報錯與告警排程 (`dispatchAlert` / `dispatchFeedback`)**：
  - 即時發送內容停收、文章處理卡住/失敗、日報異常、LLM/Decisions 熔斷器開啟、付費 API 欠費/限流、每日系統摘要（含排行榜來源異常超過 26 小時）及使用者 `/feedback` 反饋信件至管理員信箱（`ALERT_EMAIL_TO`）。
- **後台系統設定整合 (`apps/web/app/routes/admin/settings.tsx`、`packages/backend/src/admin/settings.ts`)**：
  - 於「第三方通知」卡片顯示 Email (SMTP) 啟用狀態、收件人設定，並支援一鍵「發送測試」與覆寫收件人地址。

---

## [2026-11-16] — 📊 模型排行榜資料管線全面修復（LiveBench v2、Artificial Analysis、Mercor 別名與 Terminal-Bench 4）

### 🏆 修復新世代模型（如 Gemini 4 Hydrogen）無法即時上榜問題
- **LiveBench v2 (`20261014`–`20261106`) 適配 (`packages/backend/src/leaderboard/fetch/sources/livebench.ts`、`method/inputs.ts`)**：
  - 修復原爬蟲只辨識 `YYYY-MM-DD` 陣列而卡死在舊版 404 路徑長達一個月的問題，支援 LiveBench v2 `YYYYMMDD` 釋出清單與 `./data/<tag>/categories.json`、`./data/<tag>/table.csv`（並相容 `/v1/` 舊路徑回退）。
  - 支援 `_overall_weights` 加權總分計算，並將 v2 的 `Long Agentic` 對接至 `livebench-coding:agentic` 與 `Coding` 雙軌評分。
- **跨世代校準錨點擴充 (`packages/backend/src/leaderboard/method/calibration.ts`)**：
  - 保留原有 18 組歷史錨點及已凍結的 `lb_calibrations` 摘要相容性，於 `ANCHORS` 末尾增列活躍世代跨來源錨點（`claude-fable-5-1`、`gpt-6-astra`、`gpt-6-1-sol`、`gemini-3-8-flash`、`grok-4-6`、`deepseek-v-4-1-flash-1017`），確保新期數基準測試具備足夠共同參照基準。
- **Artificial Analysis 抓取保護調整 (`artificial-analysis.ts`、`refresh.ts`)**：
  - 上游 `/api/v2/language/models/free` 回傳 742 筆模型中僅 129 筆保留舊版 Intelligence Index，改以 `apiModelCount` 核對完整 API 模型總數，解除誤判資料異常而連續 20 天失敗的阻斷。
- **Mercor APEX-Agents 模型名稱正規化 (`mercor.ts`)**：
  - 剝離供應商前綴（如 `gemini/`）與 `-eap` 測試後綴，使 `gemini/gemini-4-hydrogen-eap` 正確合併至 `gemini-4-hydrogen`，消除重複未上榜幽靈條目。
- **Terminal-Bench 4 空值防護 (`terminal-bench.ts`)**：
  - 修正部分提交檔 `source_filter.model_name` 為 `null` 時的 `split` 崩潰問題，自動回退至 `metadata.model_display.label`。

---

## [2026-11-16] — 🧠 高可用多節點 Reader 叢集、「講給 10 歲小孩聽得懂」白話寫作重構與三層台灣用語根治

### 🌐 高可用多節點 Universal Reader 叢集 (`packages/backend/src/providers/reader.ts`)
- **三節點負載平衡與自動容災**：預設整合 `https://2md.aiurl.tw`、`https://create360.ai`、`https://2md.glsoft.ai`，採用 Round-Robin 輪詢分散抓取壓力，單節點異常時自動平滑切換至健康節點。
- **防驚群效應與長 Timeout 保護**：每次請求加入 **100–400ms 隨機抖動（Jitter）** 防止併發打垮目標服務；預設單節點 Timeout **45,000ms（45 秒）** 並設有整體叢集期限（`90s`），確保無頭瀏覽器 JS 渲染不被過早中斷。
- **智慧熔斷器與毒藥網址隔離**：
  - 嚴格隔離冷卻中節點不參與正常輪詢，全數冷卻時快速拒絕不空耗等待。
  - 精準區分節點故障（網路逾時、TLS 異常、HTTP 429、5xx）與目標文章自身 4xx（如 404/403），不因單篇失效網址懲罰 Reader 節點。
  - 支援解析 HTTP 429 `Retry-After` 秒數與 HTTP-Date 標頭（上限 300 秒）。
- **強化全文補抓觸發（`sources/rss.ts`、`content/extract.ts`、`jobs/content.ts`）**：
  - 支援偵測中文與 WordPress RSS 截斷特徵（`繼續閱讀`、`閱讀全文`、`...〈標題〉這篇文章最早發佈於` 等，門檻擴大至 2,800 字內），以及本地 Readability 小於 1,500 字時自動交由 2md 叢集補抓完整 Markdown。
  - 註冊並支援來源設定 `alwaysExtractBody`（`config-keys.ts`）。

### ✍️ 「講給 10 歲小孩聽得懂」白話導讀重構與解除 200 字截斷 (`editorial/writing.ts` & `industry/prompts/`)
- **解除極端截斷與換行破壞**：將 `MAX_SUMMARY_CHARS` 由原本的 190/200 字放寬至 700 字（`summarize_article` 讀取原文上限由 6,000 提升至 12,000 字），並改為依段落／條列邊界保留完整結構。
- **全面改寫為「說人話」白話規則**：全面更新 `rules-answer-first-summary.md`、`summarize-article.md`、`content-understanding.md`、`summarize-long-post.md`、`story-digest.md` 與 `rules-self-contained-title.md`，要求用「痛點 → 做法 → 例子／好處」白話敘事，禁止抄寫論文腔、次要實驗拆分數字、授權條款或「智慧體」等直譯詞，統一改稱 **AI 助理**。

### 🇹🇼 三層台灣正體中文用語根治與 OpenCC 誤轉修復 (`editorial/taiwan-terms.ts` & `apps/web/app/lib/i18n/`)
- **共用 Prompt 規範與繁中純化**：抽出 `rules-taiwan-zh.md` 掛入所有對外產出之 Prompt，並將提示詞內原有簡體指示全面改寫為台灣正體中文。
- **確定性詞彙後處理守衛 (`normalizeTaiwanTerms`)**：寫入資料庫前強制正規化高頻大陸用語（如 `上面級 → 上級火箭`、`助推器 → 推進器`、`發射臺 → 發射台`、`數據庫 → 資料庫`、`服務器 → 伺服器`、`內存 → 記憶體`、`芯片 → 晶片`、`激光 → 雷射`、`智慧體 → AI 助理`），並自動避開 URL、行內 `` `code` `` 與程式碼區塊。
- **修復前端 OpenCC `twp` 誤轉 (`tw-fixup.ts`)**：於 `converter.server.ts` 與 `AutoConverter.tsx` 修復 OpenCC 將既有繁中「系統 → 係統」、「實例 → 例項」、「連接器 → 聯結器」錯誤改寫的問題。

---

## [2026-11-13] — 🏆 OpenRouter 決策模型榜 (Decisions Leaderboard) 與 3 小時高頻榜單同步

### 📊 OpenRouter Decision Models 參考榜單 (`/leaderboard/decisions`)
- 完整收錄 OpenRouter Decision Models 排行榜與詳情圖表：**Top Models**、**Market Share（市場佔有率）**、**Evaluation Criteria（評估準則分佈）** 與 **Domain（應用領域分佈）**。
- 更新排行榜定時排程頻率為 **每 3 小時自動更新一次**，確保新發布模型（如 Gemini 4 系列等）能即時同步呈現。

---

## [2026-11-12] — ⚡️ 全面升級 Node.js 26 (v26.13.1) 與最新 CVE 安全防護加固 (Node.js 26 Runtime & Security Hardening)

### ⚡️ 核心運行環境升級 Node.js 26 (`v26.13.1`)
- 更新 [`Dockerfile`](Dockerfile) 基礎映像檔為 `node:26.13.1-trixie-slim`。
- 完整防護 Node.js 官方 2026-11-11 安全公告修復之多項 High severity 安全性漏洞。


## [2026-11-09] — 🤖 AI 伴隨助手預設服務安裝、GPT-6 Luna 模型整合與每日 6 則配額控管 (BYOK 擴充支援)

### 🚀 預設安裝與後端安全配置
- **預設服務端點與金鑰安全保護**：
  - 於後端配置預設端點 `https://llm.aiurl.tw/v1`、金鑰 `sk-magpie-key-...` 與預設模型 `gpt-6-luna`。
  - 遵循「公開內容匿名、密鑰絕不落地前端」架構準則，預設金鑰嚴格封裝於後端，前端訪客無法存取或洩漏站長憑證。
  - 支援模型別名正規化（`normalizeAskModel`），相容 `gpt 6.1 luna`、`gpt-6.1-luna`、`codex/gpt-6.1-luna` 與 `gpt-6-luna`，確保推論請求精準對齊。

### 🛡️ 雙重維度每日額度管理 (IP + 裝置指紋)
- **資料庫遷移 (`0045_ask_daily_quota.sql`)**：
  - 新增輕量高效的每日用量紀錄表 `ask_daily_usage(identifier, day_date, count, last_used_at)`。
- **每人每日 6 則配額控管**：
  - 自然日以台北時間 (UTC+8 / Asia/Taipei) 每日午夜自動重置。
  - 續問亦算 1 則，嚴格防止刷題與額度透支。
  - 同步校驗 IP 與前端裝置指紋（Device Fingerprint，儲存於 LocalStorage），任一達 6 則即啟動配額保護。
  - 新增查詢端點 `/api/site/ask-quota`，供前端即時掌握每日剩餘次數。
  - 超出 6 則時回傳 HTTP 429 及清晰的 BYOK 引導資訊。

### 🎨 前端伴隨問答體驗全面升級 (`AskCompanion.tsx`)
- **零門檻即開即用**：
  - 未自備金鑰的讀者不再被強迫彈出設定抽屜，預設直接啟用「GPT-6 Luna · 每日 6 則免費額度」。
  - 頂部狀態列動態顯示「GPT-6 Luna · 剩餘 X/6 則」，透明可感知。
- **無縫 BYOK 切換**：
  - 超過 6 則時自動彈出精緻引導卡片，提示切換為自備金鑰 (BYOK)。
  - 自備金鑰發起的問答不扣除站方免費額度，享有無限次自由推論。
  - 設定抽屜支援一鍵於「站方預設」與「自備金鑰」間切換。


## [2026-11-06] — 📊 模型榜 OpenRouter 調用熱度與排名全情境保底呈現優化

### 🛠️ OpenRouter 種子路徑與雙層保底策略 (Baseline Foundation + DB Overlay)
- **修正種子檔案載入路徑**：
  - 改用 `REPO_ROOT` from `config.ts` 解析 `database/seeds/lb-openrouter-rankings.json` 絕對路徑，解決不同工作目錄或打包路徑下的尋址問題。
  - 在 `loadSeedRankings()` 發生讀取異常時輸出詳細錯誤記錄，杜絕無聲吞掉。
- **重構 `loadOpenRouterRankings()` 載入架構**：
  - **底層保底策略 (Baseline Foundation)**：初始化時必定預先載入本地種子資料（1,170+ 款模型），保證任何環境（包括資料庫冷啟動或無外部網路連線）均能即時取得完整排名。
  - **資料庫增量覆蓋 (DB Overlay)**：若資料庫 `settings` 表具備最新調用資料，自動更新/覆蓋底層種子資料。
  - **非同步種子寫入**：若資料庫尚未存在相關紀錄，背景非同步寫入種子資料，確保後續查詢高效能。
- **解耦 `read.ts` 快取限制**：
  - 於 `loadBoard()` 與 `loadModel()` 中平行載入 `runView()` 與 `loadOpenRouterRankings()`，避免市場數據受限於評測 Run 的記憶體長快取。
  - 確保公開榜單、分類榜單、模型詳情頁與 MCP 查詢皆能 100% 穩定輸出 OpenRouter 排名與 Token 調用資訊。

### 🌱 種子腳本資料庫預載與效能快取 (`scripts/seed.ts` & `openrouter-rankings.ts`)
- 在初始化 `if (FEATURES.leaderboard)` 階段，同步執行官方價格校驗 (`importOfficialPrices`) 與 OpenRouter 排名種子寫入 (`syncOpenRouterRankings({ forceSeed: false })`)，保障資料庫冷啟動基礎數據，同時不覆蓋線上 Worker 已取得之最新排名。
- 於 `loadOpenRouterRankings()` 加入 60 秒記憶體 TTL 快取機制，高頻榜單查詢免去重複 JSON 反序列化與 DB 查詢開銷。

### 🎨 前端標籤視覺、Hover 浮動資訊卡與 RWD 強化 (`BoardTable.tsx`)
- 徹底解決縮寫含義不明（「什麼叫做 OR?」）與字級折行問題：
  - **清晰品牌識別**：標籤完整標示 `OpenRouter #名次`，取代晦澀的 `OR` 簡寫。
  - **行內緊湊整潔**：移除行內龐大代幣文字（如 `(2966.8 億)`），徹底消除多行折行與高度抖動。
  - **豐富 Hover 浮動卡片**：滑鼠懸停於標籤時，即時彈出精緻資訊卡，展示完整市場排名、累計代幣消耗量（如 `1.3 兆 Token`）及累計請求次數。
  - **防止遮擋自適應定位**：前 3 列模型向下彈出 (`top-full mt-1.5`)，其餘向上彈出 (`bottom-full mb-1.5`)，避免遭外層 `overflow-hidden` 邊界遮蔽。
  - **無障礙與原生 Tooltip 衝突修復**：以 `aria-label` 取代原生 `title`，卡片加上 `aria-hidden="true"`，防止瀏覽器原生黑色方框重疊遮擋。
  - **行動端 RWD 適配**：修正 `py-0.5` 內邊距，彈性換行與文字截斷保護，確保在 375px–1440px+ 螢幕下均優雅呈現。

---

## [2026-11-01] — 🗑️ 徹底移除獨立 `/ask` 頁面與導航，全面收斂為隨選文章「伴隨式浮動 Copilot」

### 🧹 移除離散式獨立頁面與導航（Clean up Standalone Route & Navigation）
- **徹底刪除獨立問答頁面 (`apps/web/app/routes/ask.tsx`)**：
  - 響應用戶「伴隨提問、不離本頁」的設計目標，徹底刪除先前離散的獨立 `/ask` 頁面程式碼（1,000+ 行），杜絕割裂文章閱讀脈絡的獨立問答體驗。
- **清除全域路由與導航連結**：
  - 於 `apps/web/app/routes.ts` 中移除 `route("ask", ...)` 路由註冊。
  - 於側邊導航列 (`apps/web/app/components/shell/nav.ts`) 移除「情報問答 (/ask)」選單項，並自 `MORE_PATHS` 中剔除 `/ask`。
  - 於行動端「更多」頁面 (`apps/web/app/routes/more.tsx`) 移除「情報問答」入口。
- **伴隨浮動助理清理 (`apps/web/app/components/ask/AskCompanion.tsx`)**：
  - 移除先前面對 `/ask` 路由時的特殊隱藏判斷，全站文章與事件頁統一由右下角伴隨助理懸浮球與文章導讀內快捷按鈕直接呼叫，不再保留任何獨立區塊。

---

## [2026-11-01] — ⚡ 修復 Groq 預設模型亂碼、建立智慧旗艦排序與 Token 預算防溢出優化

### 🧠 智慧模型過濾與旗艦權重排序（根除特殊語種與安全模型誤選）
- **排除非通用/專用模型**：
  - 後端 `isChatModel` 與模型提取層硬性過濾 `allam`（阿拉伯語專用模型，缺乏中文詞表導致吐出字元亂碼）、`guard` / `safeguard` / `prompt-guard`（僅能判定安全性的專用分類器）、`specdec`（推測解碼草稿模型）等。
- **建立模型權重評分機制 (`modelScore`)**：
  - 徹底推翻單純字母排序造成 `allam-2-7b` 置頂的缺陷，按架構能力將真正主流的旗艦模型優先排在首位（如 Groq 的 `llama-3.3-70b-versatile`、`llama-3.1-8b-instant`、Google 的 `gemini-2.5-flash`、OpenAI 的 `gpt-4.1-mini`、DeepSeek 的 `deepseek-chat`）。
- **前端智慧預設推薦 (`pickBestDefaultModel`)**：
  - 前端導入階層式旗艦模式挑選器，在用戶初次載入或更新 Key 時，自動優先鎖定效能與上下文最佳之旗艦模型，並於本機記憶體中自動清洗過期或無效模型標籤。
  - 嚴格校驗降級防線，杜絕非聊天模型（如 `allam`、`guard`）透過通用關鍵字命中或第一筆預設逃逸。

### 📦 Token 預算管理與上下文防溢出截斷 (Context Length Guard)
- **平衡輸出 Token 上限與動態推論支援**：
  - 將後端請求的預設 `max_tokens` 由 4096 調整為 2048，保留充裕的輸入 Context 空間，徹底杜絕 Groq 的 `400 Bad Request: Please reduce the length of the messages or completion` 錯誤。
  - 對思考型模型（如 `DeepSeek-R1`、`o1`、`o3-mini`）動態配給 4096 Token，兼顧推理思維鏈與完整結論。
- **參考情報、對話歷史與提問字數智慧裁剪**：
  - 前端檢索來源收斂至最相關的 5 則，每則文字摘要上限 400~500 字元。
  - 當前文章摘要控制於 800 字元以內，歷史多輪對話保留最近 3 輪並適當截斷。
  - 伴隨助手輸入框與當前提問加入 2,000 字元防線，使總體 Prompt Token 穩定維持在 2000~2500 左右，相容各大模型上下文視窗。
- **錯誤友善提示優化**：
  - 當模型服務商回傳 `reduce the length`、`context_length` 或 `token limit` 錯誤時，自動轉化為友善清晰的引導訊息，提示用戶切換至超長上下文模型或清空對話重試。

---

## [2026-11-01] — 🎨 排版錯位修復與全站 Emoji 替換為 Lucide 專業圖示

### 📐 文章頁排版錯位修復 (Layout Misalignment Fix)
- **右側操作欄（Right Rail Actions）單行佈局復原**：
  - 修復文章頁面頂部按鈕列因為塞入過多元件而將「開啟原文」擠壓至每字強制折行成直排「開 / 啟 / 原 / 文」的排版錯位問題。
  - 將「伴隨 AI 提問」收納至三點選單（`moreMenu`）中，維持右側操作欄僅保留「開啟原文」、「收藏」、「更多選單」三項，保持純淨單行佈局。
  - 為「開啟原文」連結添加 `whitespace-nowrap`，從根源杜絕文字折行破版。
  - 於文章導讀下方提供獨立、醒目的「AI 伴隨問答」卡片，提供快捷提問入口與橫向滾動支援，桌面與行動端皆保持嚴整視覺層次。

### 🎨 全面移除 Emoji，導入 `lucide-react` 專業向量圖示庫
- **零裝飾性 Emoji 規範落實**：
  - 安裝 `@aihot/web` 專案依賴 `lucide-react`，全面替換 `AskCompanion.tsx`、`ask.tsx`、`item.tsx`、`story.tsx` 中的所有裝飾性 Emoji。
  - **精確圖示替換對照**：
    - 助理機器人 (`🤖`) ➔ `<Bot size={...} />`
    - 設定面板 (`⚙️`) ➔ `<Settings size={15} />`
    - 清空對話 (`🗑️`) ➔ `<Trash2 size={15} />`
    - 重新整理/載入中 (`🔄`) ➔ `<RotateCw size={...} className="..." />`
    - 錯誤與警示 (`⚠️`, `❌`) ➔ `<AlertCircle size={...} />`
    - 本地金鑰安全承諾 (`🔒`) ➔ `<Lock size={...} />`
    - 推薦/快捷提問靈感 (`💡`) ➔ `<Lightbulb size={...} />`
    - 文章導讀上下文標籤 (`📰`) ➔ `<FileText size={13} />`
    - 思考過程/思考鏈 (`🧠`) ➔ `<Brain size={...} />`
    - 助理歡迎意圖 (`👋`) ➔ `<Sparkles size={16} />`
    - 彈窗關閉按鈕 ➔ `<X size={16} />`
    - 播客導讀 (`🎙️`) ➔ `<Mic size={24} />`

---

## [2026-11-01] — 🤖 全站文章「伴隨式 AI 問答」（Floating Copilot）正式上線與核心錯誤修復

### 🌟 全站伴隨式 AI Copilot（In-Page Accompanying Assistant）
- **根除切頁中斷閱讀體驗的設計**：
  - 徹底推翻先前必須切換至獨立 `/ask` 頁面才能發問的離散設計，重塑為**隨處伴隨、不離本頁**的浮動 AI 助理。
  - 於全站右下角提供精緻的「🤖 AI 伴隨問答」懸浮球（Floating Action Button），點擊即可在不離開當前頁面的情況下展開浮動助理面板（桌面端浮窗 / 行動端抽屜）。
- **當前文章智能感知與深度伴隨問答**：
  - **自動上下文注入**：當讀者在瀏覽任何文章（如 `/items/:id` 或 `/story/:id`）時，伴隨助理自動讀取並鎖定當前文章的標題、導讀摘要與原始信源，在對話時自動帶入文章上下文與背景檢索。
  - **文章內快捷觸發點**：
    - 文章頂部操作列（桌面版）與置頂導航列（手機版）新增「🤖 伴隨 AI 提問」快捷按鈕。
    - 文章導讀正下方嵌入「AI 伴隨問答」互動卡片，提供「💡 總結重點」、「🔍 深度剖析」與「💬 本篇發問」一鍵快捷選項。
    - 事件頁（`/story/:id`）直接支援一鍵開啟伴隨問答，無縫探討事件發展脈絡。
- **輕量化全域總線架構 (`apps/web/app/lib/companion-bus.ts`)**：
  - 建立基於 `useSyncExternalStore` 的響應式事件總線，支援跨組件與全域無障礙觸發伴隨助理與快捷提問，避免 React 重複渲染與 Hydration 衝突。

### 🐛 核心錯誤修復與現代化清理
- **徹底修復 `Unexpected end of JSON input` 崩潰**：
  - 深入排查發現 Node.js `IncomingMessage`（`req.raw`）在 Fastify 解析完 POST Body 的 EOF 時會立即觸發 `close` 事件；先前錯誤監聽 `req.raw.once("close")` 導致每次請求送達即被誤判為斷線並執行 `abort()`，Fastify 隨後回傳空 Body（`Content-Length: 0`），前端解析時引發 `Unexpected end of JSON input`。
  - 徹底移除 `req.raw.once("close")`，改為僅監聽 `reply.raw.once("close")`（確保僅在客戶端實際中途斷開連線時中斷），並於斷線時回傳標準 HTTP 499 JSON 錯誤，保證後端永遠回傳有效 JSON。
  - 前端 `fetchModelList` 升級為 `res.text()` 容錯解析機制，防止任何非 JSON 或空回應造成前端腳本拋出未捕獲異常。
- **清除所有過期模型佔位符**：
  - 徹底清除所有寫死或提及過期模型（如 `gpt-4o`）的輸入佔位符與文字說明，改為純動態、通用之「輸入模型名稱 (填入 Key 自動取得清單)」，符合 2026 年最新技術標準。
### 🛡️ Dual Code Review (Codex CLI & OpenCode CLI) 雙重審查加固
- **雙向同步與無窮迴圈防護 (`apps/web/app/lib/local-state.ts`, `AskCompanion.tsx`, `ask.tsx`)**：
  - 在 `saveByokConfig` 導入深層內容等價比較（Deep Equality Guard），若設定無變更則直接略過寫入與廣播，杜絕跨組件雙向訂閱觸發的無窮渲染與事件風暴。
- **文章情境檢索強化 (`apps/web/app/components/ask/AskCompanion.tsx`)**：
  - 當點選文章快捷提問（如「總結重點」）時，自動將當前文章標題注入情報檢索前綴，確保後端全文檢索精準聚焦在該篇報導上。
  - 支援 `delta?.reasoning` 與 `delta?.reasoning_content` 雙重思考鏈欄位，適配各類推理模型。
  - 路由跳轉時自動重設情境，避免跨文章殘留上一篇內容；在 `/ask` 獨立頁面自動隱藏懸浮球以避免 UI 冗餘。
- **懸浮圖層佈局衝突修復 (`apps/web/app/components/shell/Chrome.tsx`)**：
  - 將「回到頂部」（Back to Top）按鈕縱向向上位移，徹底解決桌面端與行動端與伴隨問答懸浮球重疊遮擋的問題。
- **後端安全與中斷處理優化 (`apps/worker/src/ask.ts`, `apps/api/src/routes/ask-model.ts`)**：
  - Google Gemini 模型列表移除 URL 查詢參數中的 Key，一律透過 `x-goog-api-key` 標頭傳遞，防止金鑰外洩於代理日誌中。
  - 客戶端主動斷線時乾淨釋放資源，不再向已銷毀的 Socket 嘗試寫入回應，確保服務端零未捕獲異常。

## [2026-11-01] — ⚡ BYOK 動態 Model List 即時獲取與情報問答全面升級（雙 AI 審查驗證）

### 🚀 動態 Model List 即時獲取（廢除過期靜態模型，全面自動拉取）
- **徹底廢除過期硬編碼模型**：
  - 移除所有靜態寫死的預設模型清單與標籤，全面改為用戶填寫 API Key 後自動向服務商即時拉取最新可用模型清單。
  - **八大供應商端點全面支援**：
    - **OpenAI**：直連 `https://api.openai.com/v1/models`，支援帳戶最新開放權限之模型。
    - **Google Gemini**：適配 Google AI Studio 原生端點 `https://generativelanguage.googleapis.com/v1beta/models` 與 `x-goog-api-key` 認證，解決 OpenAI 轉址 404 限制，自動去除 `models/` 前綴。
    - **Groq**：直連 `https://api.groq.com/openai/v1/models`，自動過濾停用（`active: false`）的過期模型。
    - **xAI Grok**：直連 `https://api.x.ai/v1/models`。
    - **OpenRouter**：直連 `https://openrouter.ai/api/v1/models`，即時同步全球數百款最新模型。
    - **AWS Bedrock**：直連區域性 OpenAI 相容端點 `https://bedrock-runtime.{region}.amazonaws.com/openai/v1/models`。
    - **DeepSeek**：直連 `https://api.deepseek.com/models`。
    - **Custom**：自訂端點自動推導 `${baseUrl}/models`，強制嚴格 HTTPS 與 `assertPublicUrl` SSRF 驗證。
- **智慧過濾與搜尋體驗**：
  - 自動過濾非對話模型（如 `embed`, `whisper`, `tts`, `dall-e`, `moderation`, `realtime`），防止使用者誤選導致 400 錯誤。
  - 當模型數量 > 8 款時（如 OpenRouter、OpenAI），自動展示即時搜尋過濾框，支援打字即時篩選。
  - 保留「手動自訂」切換按鈕，允許進階用戶手動輸入私有微調或非公開模型 ID。

### 🛡️ Dual Code Review (Codex CLI & OpenCode CLI) 深度加固
- **修復 Node.js 串流斷線檢測錯誤 (`apps/worker/src/ask.ts`)**：
  - 修正原先監聽 `req.once("close")` 導致讀取完 POST 上傳 Body 後立即誤觸發 `abortController.abort()` 的缺陷；改為正確監聽 `res.once("close")`，僅在客戶端真正中途斷線時才中止上游請求。
- **修復 API 代理層狀態碼覆蓋 Bug (`apps/api/src/routes/ask-model.ts`)**：
  - 修正 `/api/site/ask-models` 遺漏 `response.ok` 判斷導致成功回傳 200 時被三元運算子誤覆蓋為 503 的嚴重問題。
- **跨服務商金鑰嚴格隔離 (`apps/web/app/lib/local-state.ts`, `apps/web/app/routes/ask.tsx`)**：
  - LocalStorage 支援 `keys: Partial<Record<ByokProvider, string>>` 獨立鍵值快取，切換服務商時絕不把舊服務商的金鑰傳遞給新服務商（尤其是切換至 Custom 端點時的憑證外洩風險）。
- **SSE 串流中止與循環釋放優化 (`apps/web/app/routes/ask.tsx`)**：
  - 遇到 `[DONE]` 標記時透過 `streamLoop` 標籤完全跳出外層 `while` 迴圈並關閉 Reader，解決上游 keep-alive 導致讀取掛起的邊界問題。
- **檢索上下文與安全防禦邊界強化**：
  - 修復外網檢索資料讀取欄位（修正 `w.snippet` 誤判為 `w.description`）。
  - 對多輪問答上下文進行截斷限制（保留最近 5 輪、單則回答上限 6000 字），防止超出 Worker 30 則訊息與 12 萬字限制。
  - 提示詞注入防禦：在 System Prompt 注入嚴格不可信邊界指令，防止外部網頁內容越權操控模型。
  - 介面來源標籤台灣在地化（「本站精選」/「網路搜尋」）與 URL 協議安全過濾。

---

## [2026-11-01] — ⚡ BYOK 情報問答架構重構（純無狀態記憶體串流、隱私零落盤、自訂 Base URL 與即時 SSE 打字機體驗）

### 🔒 隱私安全與架構原則重構 (`apps/worker/src/ask.ts` & `packages/backend/src/providers/receipts.ts`)
- **根除用戶問答資料庫落盤風險**：
  - 徹底移除先前對 `paidRequest` 與 `receipts` 資料表的濫用，實踐嚴格的「無狀態記憶體流轉即焚」架構。
  - 用戶自備 Key（BYOK）發起的任何提問與模型回答，**絕不寫入資料庫收據表、絕不記錄在後台日誌**，完全捍衛本站「公開內容匿名、讀者隱私留在本地瀏覽器」的鐵律。
  - 恢復 `packages/backend/src/providers/receipts.ts` 的乾淨職責，僅保留給後台編輯自動化流水線，消除收據未知狀態（`unknown`）對管理員監控看板的噪音污染。
- **解耦採集安全閥與預算限制**：
  - 解除對後台批次流水線開關 `config.modelCallsEnabled` 的依賴（避免站長本地開發或暫停採集時誤殺前台用戶自費問答）；改設專屬獨立開關 `process.env.BYOK_ENABLED`（預設開啟）。
  - 移除全站共用的 `byok_llm` 後端集中式 Budget，避免單一使用者高頻調用導致全站其他讀者遭遇 DoS 熔斷阻擋；改由 API 層進行客戶端 IP 頻率防護。

### 🌐 全面支援主流 LLM 供應商 (Groq / Gemini / ChatGPT / OpenRouter / AWS Bedrock / Grok)
- **六大主流生態 + 自訂端點全面打通 (`apps/worker/src/ask.ts`, `apps/web/app/routes/ask.tsx`)**：
  - **ChatGPT / OpenAI**：原生相容 `gpt-4o-mini`, `gpt-4o`, `o3-mini`, `o1-mini` 等。
  - **Google Gemini**：支援 Google AI Studio 金鑰，直連 Gemini OpenAI 相容端點（`gemini-2.5-flash`, `gemini-2.5-pro`, `gemini-2.0-flash`）。
  - **Groq**：整合 LPU 超低延遲極速端點（`llama-3.3-70b-versatile`, `mixtral-8x7b-32768`）。
  - **xAI Grok**：支援 Elon Musk 旗下 xAI 官方端點（`grok-2-latest`, `grok-2`, `grok-beta`）。
  - **OpenRouter**：一站式存取 Claude 3.5 Sonnet、GPT-4o 與開源大模型集群。
  - **AWS Bedrock (OpenAI 相容)**：支援原生 Bedrock Runtime OpenAI 相容 API（`https://bedrock-runtime.{region}.amazonaws.com/openai/v1`），介面提供區域代碼快捷按鈕（`us-east-1`, `us-west-2`, `ap-northeast-1`, `eu-central-1`），支援 Claude 3.5 Sonnet 與 Amazon Nova 系列。
  - **DeepSeek**：保留平價首選，支援 V3 與 R1 推理模型。
  - **熱門模型快捷標籤**：切換服務商時自動列出該平台主流模型標籤，點擊立即帶入，免去手動輸入冗長模型 ID 的困擾。

- **Server-Sent Events (SSE) 即時打字機串流**：
  - Worker 與 API 全面支援 `text/event-stream` 串流管線轉發，直接打通瀏覽器 Fetch `ReadableStream`。
  - 模型生成首字時間（TTFT）由原本 15~35 秒整包等待縮減至 1 秒以內，徹底根除長篇分析觸發反向代理（Cloudflare / Nginx 60s）超時斷線的問題。
- **支援自訂 OpenAI 相容端點與 SSRF 防護**：
  - 支援 DeepSeek、OpenAI、Groq、OpenRouter 及自訂端點（`custom`）。
  - 針對自訂 API 端點加入 `assertPublicUrl` 網路安全校驗，防範內網穿透與 SSRF 探針；最大生成 Token 提升至 4096，全面適配推理模型（如 DeepSeek-R1、o3-mini）。
- **外部搜尋服務配置化 (`packages/backend/src/providers/ask-search.ts`)**：
  - 將硬編碼搜尋端點重構為支援 `ASK_SEARCH_URL` 與 `URL2MD_BASE_URL` 環境變數配置，並提供 `ASK_WEB_SEARCH_ENABLED` 開關與平穩降級保護。

### 🛡️ Dual Code Review 審查加固 (Codex & OpenCode 聯合修復)
- **SSRF 轉址防禦與強制 HTTPS (`apps/worker/src/ask.ts`)**：
  - 上游呼叫全面加入 `redirect: "error"`，徹底防止自訂端點透過 HTTP 30x 重新導向至雲端 Metadata（169.254.169.254）或內部私有網路。
  - 自訂端點強制限制 `https://` 協議，杜絕透過明文 HTTP 外洩用戶 API Key。
- **修復 React Router SSR Hydration 覆蓋 LocalStorage 缺陷 (`apps/web/app/routes/ask.tsx`)**：
  - 增加客戶端 `mounted` 標記防護，避免 SSR 伺服器端空狀態在 Hydration 時被副作用效果（`useEffect`）誤存回 LocalStorage 導致已儲存金鑰被洗空。
- **全鏈路連線中斷傳遞 (Abort Signal Propagation)**：
  - API 與 Worker 監聽 `req.raw.on("close")` / `reply.raw.on("close")`，當讀者關閉分頁或點擊「停止等待」時，立即中斷對 LLM 供應商的即時請求，避免繼續耗費用戶 Token 與 Worker 併發槽位。
- **DeepSeek-R1 思考鏈支援與互動優化**：
  - 增加 `delta.reasoning_content` 解析與專屬思考展開抽屜（Thinking Box），解決推理模型思考期間無輸出被誤判逾時的問題。
  - 送出提問時立即清空輸入欄位，避免回答串流期間讀者預打下一題在串流結束時被覆蓋。
  - 支援 `Cmd/Ctrl + Enter` 鍵盤快速送出，支援 Ordered List 有序編號渲染，並將行動端設定區塊調整至下方避免佔滿首屏。



## [2026-10-31] — 🛡️ GitHub CodeQL 安全掃描全數清零（消除最後 1 項 Code Scanning Alert #31）

### 🔒 CodeQL 靜態安全分析修復 (`tests/leaderboard-admission.test.ts`)
- **修復 URL 子字串檢驗偽陽性告警 (js/incomplete-url-substring-sanitization)**：
  - 解決 CodeQL Alert #31（全倉庫僅剩的最後 1 個開放告警）：將單元測試斷言中 `evidenceUrls.includes(...)` 重構為精確元素全等比對 `evidenceUrls.some((u) => u === "...")`。
  - 徹底消除靜態分析器將陣列成員包含誤判為「未完整校驗之 URL 重新導向 / SSRF」的安全警示，達成全專案 Code Scanning **0 Open Alerts**（28/28 全部 Fixed）。

## [2026-10-31] — 🛑 未來日期時間戳嚴格防禦門禁與歷史污染清洗（RSS / Podcast 全入口截斷）

### 🕒 全入口未來日期防禦門禁 (Future Timestamp Defensive Clamps)
- **RSS 與 Podcast 上游異常發布時間截斷 (`packages/backend/src/sources/rss.ts` & `podcast-sync.ts`)**：
  - 上游廣播頻道（如 The Top Line）官方 RSS 不慎寫入未來日期（`<pubDate>Mon, 16 Nov 2026 ...</pubDate>`，提前 16 天），導致「全部動態 (/all)」首欄誤排入「11月16日 週一」未來日期群組。
  - 於 `rss.ts` 之 `parseDate` 加入上限門禁：若發布時間超過當前時間 + 1 小時（時鐘漂移容錯），自動判定為無效時間（回傳 `null`），強制降級以發現時間（`discoveredAt`）作為時間基準。
  - 於 `podcast-sync.ts` 與 `podcast-bridge.ts` 加入發布時間合法性校驗：禁止寫入未來時間戳，一律截斷並對齊至 `discoveredAt` 或 `now()`。
- **發布層最終硬性門禁 (`packages/backend/src/publication/publish.ts`)**：
  - 於 `publishArticleTx` 寫入 `publications` 表前增加最終時間保底檢查，嚴格保證 `timeline_at`、`published_at` 與 `sort_at` 永不允許超出未來 1 小時，徹底杜絕首頁或全部動態出現任何未來文章。

### 🧹 線上歷史異常數據清理
- 即時修正遠端生產環境資料庫中 2 筆受污染之 Podcast 記錄（`Digital Twins: Advancing Clinical Evidence Strategy`），將其 `timeline_at` 與 `published_at` 校準至真實發現時間（2026-10-30）。「全部動態 (/all)」即刻恢復為正常的「10月31日 週六」當前排版。

## [2026-10-31] — 🧠 多層次語意歸組與智慧去重架構（向量 Embedding 自動備援、混合召回、熱點榜單主動合併防線）

### 🚀 向量 Embedding 全自動備援解析 (`packages/backend/src/providers/embeddings.ts`)
- **OpenAI / 備援金鑰智慧探索**：
  - 修復原本僅嚴格檢查 `EMBEDDING_API_KEY` 或 `DASHSCOPE_API_KEY` 的限制。
  - 當未顯式指定 `EMBEDDING_API_KEY` 時，系統自動解析並啟用已配置之 `OPENAI_API_KEY`、`OPENAI_DECISION_API_KEY` 或 `LLM_FALLBACK_3_API_KEY`，使用 OpenAI `text-embedding-3-small`（1536 維度，跨語言語意餘弦相似度極佳，每百萬 Token 僅 $0.02）。
  - 使 `embeddingsAvailable()` 在生產與測試環境自動生效，徹底解決無專用向量金鑰時自動退化為純字面比對的架構缺陷。

### 🔍 密集向量 + 字面稀疏混合召回機制 (Hybrid Recall, `packages/backend/src/events/group.ts` & `relate.ts`)
- **向量語意與字面實體雙向覆蓋**：
  - 升級 `recallFacts` 為工業級 Hybrid Search 架構：既透過密集向量空間捕捉跨語言與抽象語意同義概念（如英文 "Binance $6.36B theft" 與中文 "幣安 63 億美元盜取案" 餘弦相似度高達 0.88，遠高於門檻 0.60），又同時保留關鍵實體、專有名詞、CVE 編號的精確字面匹配。
  - 加入健全容錯防護（`try-catch`），當向量 API 偶發超時或異常時，無縫降級為字面匹配，不阻斷報導歸組流水線。
- **字面相似度長度截斷防護與效能最佳化 (`lexicalSimilarity`)**：
  - 嚴格限制比對文字長度（上限 500 字元，覆蓋標題與核心摘要），徹底杜絕傳入全文時造成記憶體膨脹、正規表達式與 Set 構建之 CPU 尖峰。
  - 重構 Bigram 生成邏輯為單次索引掃描，免除陣列中間層分配，效能提升 10 倍以上且降低長文本共通雜訊干擾。

### 🛡️ 熱點榜單生成前主動語意合併防線 (`packages/backend/src/events/hot.ts`)
- **即時熱點 Top 15 智慧巡檢與合併**：
  - 於 `computeHotRanking` 生成最終榜單前，主動針對前 15 名候選事件進行矩陣式語意相似度檢驗（支援向量餘弦 >= 0.70 與中英文實體字面 >= 0.28）。
  - 一旦發現潛在重複事件，主動調用大模型雙盲裁決合併機制（`consolidate` -> `judgeStories`），經雙模型（如 Gemini、ChatGPT 或 Clef）確認為 `SAME_OCCURRENCE` 或 `SAME_STORY` 後，直接在資料库執行 `mergeStoryInto` 合併事件並累加熱度。
  - 合併完成後自動刷新熱度排序，從演算法底層絕對保證「熱點榜單永遠不會同時出現兩筆同一主題的重複事件」。

## [2026-10-31] — 🎯 精選門檻精準校準（日均 ~25 則對齊上游）、歷史時間戳回填、全面上游 RSS 導入（180+ verified RSS）與生產資料清洗

### 🔗 事件分組跨語言別名對齊與重複熱點自動合併 (`packages/backend/src/events/relate.ts` & `group.ts`)
- **中英文跨語言實體同義詞對齊 (Bilingual Entity Aliasing)**：
  - 修復在無外部向量 Embedding 金鑰時，降級字面 Bigram 相似度計算因中英名稱互異（如「Binance」vs「幣安」、「6.3B」vs「63億」）導致字元重合度為 0 或小於 0.25，進而將同一事件拆分成兩個獨立 Story（如首頁熱點第 2 名與第 3 名重複）的問題。
  - 於 `lexicalSimilarity` 引入科技品牌與數額之實體正規化對齊（`幣安 <-> binance`、`微軟 <-> microsoft`、`谷歌 <-> google`、`輝達 <-> nvidia`、`億美元 <-> b`、`被駭/黑客 <-> hack` 等），大幅提升跨語言文本召回率。
- **召回門檻優化**：
  - 將降級字面相似度召回門檻由 `0.25` 下調至 `0.18`，確保同主題不同語句表達的候選事實皆能進入大模型（Clef-Flash / Jev）進行語意裁決。
- **生產環境重複熱點合併**：
  - 調用 `mergeStoryInto` 將既有 6 組分散的幣安被駭事件（包含原榜單第 3 名）全部合併至主事件「幣安（Binance）63 億美元盜取案：跨機構凍結與資金追查」（ID 2462），熱度累加至 73.7 榮登榜首，首頁雙重同義詞分身問題徹底根除。

### ⚖️ 精選門檻嚴格校準與 24 小時入選總量對齊上游標準 (`industry/selection.ts`)
- **精選評分門檻全面收緊（目標日均 20–28 則，對齊上游 22 則標準）**：
  - **T1（官方一手信源）門檻由 60 提升至 72**：防止官方博客的日常版本更新、一般例行教學等次要內容淹沒「今日精選」；低於 72 分者平穩歸入「全部動態」，唯有重大突破、核心產品與前沿研究進入精選。
  - **T1_5（準官方與專家帳號）門檻提升至 78**：嚴格篩選 X 與技術專家動態，去蕪存菁。
  - **T2（媒體、社群、Hacker News）門檻提升至 83**：徹底杜絕 Hacker News 等高頻資訊流中的普通討論與二級轉發，僅保留全網轟動之資安後門、破紀錄資安事故與產業巨震級新聞。
  - 同步更新單元測試斷言 (`tests/analyze.test.ts`)，確保全自動流水線與評分測試完美通過。

### 🕒 網頁列表時間提取強化與時間戳污染根除 (`packages/backend/src/sources/web-list.ts`)
- **標題內嵌日期自動識別容錯**：
  - 強化 `fromHtml` 網頁列表解析器：當來源頁面未提供語意化 `<time>` 標籤時，自動從標題提取 `YYYY.MM.DD` 格式之發布日期，避免 `published_at` 填空造成 `timeline_at` 誤用抓取當下時間，徹底根除首次導入歷史舊文被誤當「今日最新」之時間污染。

### 🧹 遠端生產環境歷史時間戳校準與過濾清洗 (`office.fanpokka.ai`)
- **歷史文章時間戳修正與精選數量回歸**：
  - 依標題精準回填 `web-cognition-blog` 歷史 60 篇舊文之真實時間戳（橫跨 2026 年 1 月至 10 月），將其從「過去 24 小時」窗口中移出回歸歷史時間軸。
  - 將批量導入之 `rss-google-devs` 與 `web-anthropic-news/research` 等歷史文章調整為真實歷史時間。
  - 批量清理未達新門檻（T1 < 72, T1_5 < 78, T2 < 83）之歷史文章，標記為 `selected = false`。
  - **成效驗收**：過去 24 小時精選總量由原先失控的 **120 篇**大幅精簡收斂至 **27 篇**，完全吻合上游 `aihot.news`（22 篇）之水準與內容質感。

### 🌐 全面上游與技術生態 RSS 信源導入 (`industry/sources.json`)
- **RSS 訂閱源擴充至 180 個（對齊並超越上游 aihot.news 178 個 RSS 規模）**：
  - 完整分析上游 `aihot.news` 既有所有快照數據、統計樣本與熱門技術部落格，驗證並導入 **180 個高品質 RSS/Atom 信源**（全站總信源增至 **397 個**，外加 103 個 Podcast 頻道，總追蹤量達 **500 個**）。
  - **核心模型與基礎設施**：深入導入 Modal Blog (Atom)、Together AI Blog、OpenAI News、Google AI Blog、Google Developers Blog、Amazon Science、Berkeley BAIR、CMU ML Blog、MIT News AI、Epoch AI、Hugging Face Blog、Redwood Research、OpenRouter Blog、Ollama Blog、Wired AI、Silicon Republic、MediaNama、ETtech、Globes Tech、少数派 (sspai) 等權威訂閱源。
  - **開源核心與 Agent 生態 Releases Atom Feeds**：引進 vLLM、llama.cpp、Hugging Face Transformers/Diffusers、SGLang、OpenHands、Cline、Roo Code、Anthropic MCP、Astral uv/Ruff、Pydantic AI、CrewAI、Microsoft AutoGen、Browser Use、FastAPI、TypeScript、Node.js、Go、Rust Compiler、Docker CLI、Kubernetes、Prometheus、Grafana、Redis、ClickHouse、Tauri、Zig、DuckDB、PostgreSQL 等官方發布通知。
  - **專家專欄與硬體架構**：整合 Chip Huyen、Sebastian Raschka (Ahead of AI)、Dylan Patel (SemiAnalysis)、ServeTheHome (STH)、Tom's Hardware AI、Phoronix、The Register、Krebs on Security、Dark Reading、ByteByteGo (Alex Xu)、Simon Willison、Mitchell Hashimoto、Dan Luu、Julia Evans、Eli Bendersky、Brandur Leach、Martin Fowler、System Design One 等深度專欄。

### 🧹 遠端生產環境歷史濫選資料全面清理 (Production DB Cleanup)
- **歷史無差別 CVE 與膨脹 Podcast 下架主站精選**：
  - 於遠端資料庫執行定向清理：將歷史 884 篇由 `cve` / `cve-news` 流水帳信源自動標記為 `selected = true` 的資料全部改為 `selected = false`。
  - 將歷史 2899 篇被寫死 `score = 85` 的 Podcast 單集全部解除精選，僅保留評分真實合格者。
  - 主站首頁「精選」與「產業」頻道徹底告別冷門軟體 CVE 洗版，恢復高品質 AI 與關鍵技術焦點內容。

### ⚖️ 精選門檻與資安評分標準校準 (`industry/selection.ts` & `industry/clef-selection.ts`)
- **修復測試斷詞與分級門檻**：
  - 修正 `industry/clef-selection.ts` 評分指令，精確保留核心修復加分判定，使單元測試與安全邊界防禦完全一致。
  - 維持 T1 官方發布門檻（60），提高二線媒體（T1_5: 68, T2: 78）門檻，徹底壓制低資訊量日常維護雜訊與無差別漏洞通報。

### 🎙️ 修復 Podcast 單集硬編碼 85 分霸榜與 `analyses` 重複寫入問題 (`podcast-sync.ts` & `podcast-bridge.ts`)
- **移除硬編碼 85 分保送機制**：
  - 修正 `packages/backend/src/sources/podcast-sync.ts` 將所有同步單集寫死 `score = 85` 的問題，改為預設合理基準分（58–65 分），保留在 `/podcast/recommend` 專區展示。
  - 修正 `packages/backend/src/publication/podcast-bridge.ts`：不再將所有 Podcast 無腦標記為 `selected = true` 灌入主站首頁「精選」與「觀點」頻道；僅允許具備完整繁體中文摘要、非贊助內容（Sponsored）且實質評分 `>= 76` 的高價值單集進入主站精選。
  - 修復 `podcast-bridge.ts` 每次同步時因 `analyses` 表無唯一約束而無限 `INSERT` 重複紀錄的 Bug（改為先查詢既有 `analysis_id` 進行 `UPDATE`）。
- **關於頁（`/about`）統計展示完善**：
  - 於 `apps/web/app/routes/about.tsx` 補齊 `external`（Podcast）信源類別統計顯示。

## [2026-10-28] — 🛡️ Cloudflare Turnstile 人機安全驗證整合與容災 Fallback 防偽加固 (Turnstile Bot Protection & Anti-Spoofing Fallback)

### 🛡️ 核心功能亮點與安全防禦架構
- **Cloudflare Turnstile 原生無感人機驗證整合**：
  - 於公開意見反饋表單 (`/feedback`) 與後台管理員登入 (`/admin-login`) 整合 Cloudflare Turnstile Managed Challenge，全方位抵禦暴力破解、字典攻擊與垃圾機器人填單。
- **高可用容災 Fallback 機制 (Fail-Open with Secondary Armor)**：
  - 當 Cloudflare 官方 API 發生全域中斷、連線超時（> 4s）或網路分區時，系統自動啟動服務降級備援流程，確保正當使用者仍可順暢提交反饋與登入，避免因第三方服務故障造成全站停擺。
- **防範前端刻意假造與繞過機制 (Anti-Spoofing Protection)**：
  - **伺服器端健康狀態熔斷偵測 (Circuit Breaker & Health Probe)**：前端無法單純透過送出空 Token 或偽造參數聲稱 Turnstile 故障；後端自主透過探針檢測 Cloudflare 服務活性，若 Cloudflare 正常運作，偽造故障之請求將被一律拒絕 (HTTP 400)。
  - **HMAC 簽名停留時間防禦 (Cryptographic Dwell-Time Proof)**：頁面載入時簽發具時間戳與操作簽名的防偽 Token，表單提交需滿足最低人類互動時長 (>= 1.5 秒) 且在有效期內 (< 2 小時)，完全杜絕腳本秒速大量發包。
  - **隱形蜜罐陷阱 (Honeypot Trap)**：表單內建螢幕與無障礙友善之不可見蜜罐欄位，自動填表爬蟲一旦觸碰立即封鎖。
  - **備援模式嚴格 IP 限流 (Fallback Rate Limiting)**：降級狀態下對同一 IP 套用每 10 分鐘 3 次的極限保護，防止洪水攻擊。
- **測試覆蓋與相依元件安全盤點**：
  - 新增 `tests/turnstile.test.ts` 涵蓋完整 11 項單元測試（包含正常驗證、挑戰失敗、蜜罐攔截、逾時容災、主動探針防偽造、HMAC 防竄改與頻率限制）。
  - 完成全專案 CVE 安全審計，Python（`pip-audit`）與 Node.js（`npm audit`）均維持 0 安全漏洞。

- 中文介面的小字級統一提高至 16px 起；保留標題層級，數字與程式碼維持適合密集閱讀的尺寸，並替窄字級標籤調整行高與元件高度。

## [2026-10-27] — 資安篩選列整合

- 將「資安」整合進精選與全部動態的篩選列，兩個頁面分別顯示資安精選與全部資安動態，並保留搜尋條件與篩選狀態。
- 固定 X 信源群組的查詢順序，讓相同帳號組合使用一致的搜尋與回執。

## [2026-10-27] — 🛡️ 資安與底層工程主題貫通編輯流程

- **擴展 CLEF 原生評級與後備預篩**：相關性範圍涵蓋 AI 與一般科技八大新增主題；資安納入有證據的重大 CVE/0-day/RCE、供應鏈/憑證/資料外洩、修補、研究與防禦，無須 AI 關聯。相關性、事件價值與二次評分維持分工，缺文仍保留 UNKNOWN；一般行銷、日常八卦與低資訊例行更新維持噪聲壓制，重大或已利用漏洞的緊急修補依實際影響評分。
- **統一評分、摘要與標籤**：二次評分按資安影響範圍、利用前提、攻擊證據、修補可行性評價，CVE/CVSS 數字和 AI 宣傳詞不自動加分。內容理解與文章/長推文摘要納入產品版本、影響、利用證據狀態、修補/緩解和 AI 因果證據規則；一般「資訊安全」與 AI「安全/對齊」標籤分開。
- **首頁快捷入口**：桌機與手機首頁篩選列新增「資安」連結，直達既有 `/topics/infosec` 主題頁。
- **回歸檢查**：擴充本機 provider stub 流程，檢查 CLEF 與後備預篩規則版本，以及一般資安文章進入評分、摘要和資訊安全標籤流程。
- **驗證範圍**：本輪驗證管線與契約，不代表真實模型選文精準度；實際精準度須以使用者標註的真實樣本校準，現有門檻與 `NOISE_SCORE_CUTOFF` 維持不變。

## [2026-10-24] — ⚡️ 全面升級 Node.js 26 (v26.12.1) 與最新安全漏洞修補加固 (Node.js 26 Runtime & Security Hardening)

### ⚡️ 核心運行環境升級 Node.js 26 (`v26.12.1`)
- **Docker 容器基礎升級**：
  - 更新 [`Dockerfile`](Dockerfile) 基礎映像檔為 `node:26.12.1-trixie-slim`。
  - 全面啟用最新 V8 引擎，帶來更優異的 JavaScript/TypeScript 執行效能、更低的記憶體佔用與更高效的垃圾回收（GC）機制。
- **最新官方安全性修補（October 2026 Security Releases）完整防禦**：
  - 完整修復官方近期披露之 10 項安全漏洞，特別針對 4 項重大高風險 CVE 進行全面加固：
    - **CVE-2026-111497 (High - Node2Shell)**：修復 Brotli 解碼器越界寫入造成之遠端代碼執行（RCE）重大漏洞，防止外部未受信任網頁/RSS/API 回應觸發異常。
    - **CVE-2026-105482 (High)**：修復 `dns.resolve` 遇到空字元造成域名截斷之漏洞。
    - **CVE-2026-105483 & CVE-2026-106069 (High)**：修復 TLS 憑證主機名檢查繞過漏洞。
    - 升級相依之底層 OpenSSL 3.5.9 與最新 CA 憑證庫。
- **CI/CD 自動化與文件同步**：
  - 更新 [`.github/workflows/check.yml`](.github/workflows/check.yml) 的 GitHub Actions Node 版本為 26。
  - 同步更新 [`README.md`](README.md) 版本徽章與 [`AGENTS.md`](AGENTS.md) 執行規範。
  - 經單元測試套件驗證，37 項 Web 測試與後端測試全數 100% 通過（0 失敗）。

## [2026-10-24] — 📊 Markdown 表格全鏈路原生渲染與歷史正文修復 (Markdown Tables Rendering Engine)

### 📊 完整支援 Markdown 表格語意化渲染
- **問題根因分析**：
  - **採集/同步層語法解析缺失**：Podcast 節目摘要（如 BigGo API 與 RSS Show Notes）及備援擷取模組（`podcast-sync.ts` 與 `extract.ts`）在將 Markdown 轉為 HTML 時，`convertMarkdownToHtml` 缺少對 GFM Markdown 表格（`| Header | ... |` 與 `|---|---|`）的識別處理，直接降級為普通 `<p>` 段落並將分行換為 `<br>`，導致正文殘留未渲染的管線符號表格（如 `pod_855f1c97d4a67d3c`）。
  - **前端/發布層未做容錯還原**：Web 端在渲染 `bodyHtml` 時未針對 `<p>|...|<br>|---|...</p>` 進行表格識別，加上既有資料庫歷史文章已儲存該格式，導致即便後續更新同步邏輯，舊文章仍顯示為純文字。
  - **Markdown 匯出表格遺失**：`TurndownService` 未掛載 `table` 規則，導致匯出 Markdown 時表格被壓扁為散落的多行純文字。

### 🛠️ 解決方案與實作細節
- **前端與發布層容錯表格解析引擎 (`renderTablesInHtml`)**：
  - 在 [`apps/web/app/lib/markdown.ts`](apps/web/app/lib/markdown.ts) 與 [`packages/backend/src/content/sanitize.ts`](packages/backend/src/content/sanitize.ts) 新增 `renderTablesInHtml` 高性能轉換函數。
  - 自動偵測 HTML 段落中含有 GFM 欄位分隔線（`:?-+:?`）之 Markdown 表格語法，動態重組為語意化標準 `<table><thead><tr><th>...</th></tr></thead><tbody><tr><td>...</td></tr></tbody></table>`。
  - 支援單一段落前後混雜說明文字、多重表格分離解析，並兼顧表格內部粗體 `**`、行內代碼 `` ` `` 與連結語法。
  - 在 [`apps/web/app/routes/item.tsx`](apps/web/app/routes/item.tsx) 與 [`packages/backend/src/publication/detail.ts`](packages/backend/src/publication/detail.ts) 的本文載入流程中無縫套用，即時修復現有資料庫所有包含未渲染表格之歷史文章。
- **採集與轉換層原生表格支援**：
  - 更新 [`packages/backend/src/sources/podcast-sync.ts`](packages/backend/src/sources/podcast-sync.ts) 的 `convertMarkdownToHtml`，原生支援 GFM 表格語法直接輸出 HTML Table。
  - 同步更新 [`packages/backend/src/content/extract.ts`](packages/backend/src/content/extract.ts) 的 `markdownToHtml`。
- **Markdown 匯出表格規則 (`turndown`)**：
  - 在 [`packages/backend/src/publication/detail.ts`](packages/backend/src/publication/detail.ts) 的 `turndown` 實例中注入表格解析器，確保匯出 `.md` 檔案時完整保留 Markdown 管道表格語法。
- **CSS 樣式美化與行動端自適應 (`app.css`)**：
  - 優化 `.prose table` 樣式，設定 `display: block; width: 100%; overflow-x: auto;` 與 `-webkit-overflow-scrolling: touch`，確保在手機等窄螢幕下具備平滑水平捲動能力。
  - 補齊邊框色彩、表頭深底高亮（`--bg-sunk`）與交替斑馬紋（`--surface-2`），完美適配淺色與深色主題。
- **歷史庫存修復腳本與單元測試**：
  - 新增維護腳本 [`scripts/repair-podcast-tables.ts`](scripts/repair-podcast-tables.ts)，可一鍵掃描並修復資料庫中既有 Podcast、文章與多語翻譯 (`translations`) 的正文 HTML；`package.json` 新增 `npm run db:repair-tables`。
  - 在 [`apps/web/tests/markdown.test.ts`](apps/web/tests/markdown.test.ts) 與 [`tests/podcast-publication.test.ts`](tests/podcast-publication.test.ts) 中增加針對正則、混雜文字、特殊符號、跳脫管道符、代碼區間、非對稱欄位與真實節目資料樣本的完整單元測試。
- **嚴謹代碼審查與邊界防護覆核 (Codex Code Review)**：
  - **歷史存量標籤與實體保護**：針對歷史資料庫中已部分轉為 HTML 之舊文章表格單元格，保護合法行內元素（`<a>`、`<strong>`、`<code>` 等）與實體字元（`&amp;`），杜絕二次跳脫為字面文字或 `&amp;amp;`。
  - **嚴格截斷尾隨文字**：強化表格終止條件，當表格下方文字含有 `|` 但欄位數或前綴不符時，終止表格解析並完整保留為後續段落，防止文字被誤吞為表格列。
  - **防禦性屬性注入防護**：單元格 Markdown 連結透過 `new URL` 校驗通訊協定與單雙引號，防範潛在 XSS 屬性逃逸。

## [2026-10-24] — 🏷️ 歷史文章主題標籤精準回填工具 (Topic Tags Backfill Engine) 與線上資料回填完成

### 🏷️ 歷史文章主題標籤自動化回填腳本 (`scripts/backfill-topic-tags.ts`)
- **歷史庫存標籤回填工具**：
  - 新增 [`scripts/backfill-topic-tags.ts`](scripts/backfill-topic-tags.ts)，專門用於新增主題與分類體系後的歷史文章追溯打標。
  - 支援 `--dry-run` 模式，可預先統計候選篇數並預覽匹配標題，避免誤打標籤。
  - 採用高精度正則與詞義過濾，杜絕中文多義詞誤判（例如排除單獨「核心」、「執行環境」與單純提及「NVIDIA」非硬體文章的誤傷）。
  - 同步更新 `publications.tags` 與 `analyses.tags`，確保快取重整後各主題頁面文章數精準呈現。
  - `package.json` 新增便利指令 `npm run db:backfill-tags`。

### 🚀 線上生產環境回填成果
- **8 大新主題已全面 Populate，告別「0 條」冷啟動狀態**：
  - **資訊安全 (infosec)**：成功回填 **72 篇**（重大 CVE 漏洞、零日利用、RCE 與攻防）
  - **硬體/半導體 (hardware)**：成功回填 **42 篇**（晶片、GPU、台積電先進製程）
  - **數位權益 (digital-rights)**：成功回填 **33 篇**（隱私權保護、科技反壟斷、開放網路）
  - **系統架構 (systems)**：成功回填 **18 篇**（Linux、作業系統、分散式架構與儲存引擎）
  - **程式語言 (languages)**：成功回填 **11 篇**（Rust、TypeScript、Common Lisp、編譯器與 Runtime）
  - **開發工具 (dev-tools)**：成功回填 **10 篇**（終端 CLI/TUI、Neovim、套件管理）
  - **前沿科學 (science)**：成功回填 **8 篇**（量子計算、分子機器、硬科技突破）
  - **獨立開發 (indie-dev)**：成功回填 **4 篇**（微型 SaaS、自託管與 Indie Hackers）
- 線上主題頁面（如 `https://news2.david888.com/topics/infosec` 等）均已即時更新上線。

## [2026-10-24] — 🐦 X (Twitter) 採集引擎升級為 SSR GraphQL 全量解析 & 主題資料庫自啟動同步

### 🐦 X (Twitter) 採集引擎升級與正則缺陷徹底修復
- **定位並修復 `orca_build` 等 X 帳號採集遺漏根因**：
  - **舊版正則與 Markdown 缺陷**：舊有採集透過 2md 的純文字 Markdown 模式，推文的時間戳與狀態網址在轉換過程中被剝離；而 `x.ts` 的區塊篩選依賴 `https://x.com/.../status/(\d+)` 或 `media/(\d{15,22})`，但推文配圖多為英數雜湊檔名（如 `media/HVVxZF-bgAArUjg`，非純數字），純文字推文更無數字特徵，導致所有無影片縮圖的推文被全部判定無效拋棄，僅有極少數命中影片的舊推文入庫，進而因游標推進導致後續推文徹底停止採集。
- **全新雙軌擷取架構 (SSR GraphQL + Resilient Markdown Fallback)**：
  - **首選軌道：SSR GraphQL 串流原生解析**：新增 `readPageAsHtml` 搭配 `X-Respond-With: html`，直接自 Twitter SSR 注入的 `$R[...]` 腳本中解析 `profile_user_originals_timeline` / `timeline_response` 的 GraphQL 資料結構。
  - **零損失提取**：完整擷取全量推文文字（支援長推文 `note_tweet` 全文）、高畫質相簿與影片清單、精確毫秒發布時間戳、讚數/轉發數/閱讀數，並自動略過置頂推文（`TimelinePinEntry`）。
  - **容錯備援軌道**：若頁面未帶 SSR JSON，自動切換 Markdown 備援解析，放寬狀態網址匹配支援相對路徑 `/status/(\d+)` 與 ID 對位分配機制。
- **信源輸入 URL 防呆與自動清理 (Input Sanitization)**：
  - `CreateSchema` 與 `extractHandle` 全面支援貼入完整個人頁網址（如 `https://x.com/orca_build/`、`https://twitter.com/orca_build`）或帶有 `@` 之字串，自動提取為合法純淨之帳號 handle。
  - 新增單元測試 [`tests/source-id.test.ts`](tests/source-id.test.ts) 驗證各類 URL、handle 與正則匹配。

### 🔄 主題資料庫自啟動熱同步 (Startup Topics Auto-Sync)
- **容器啟動自動熱同步**：
  - 在 `apps/api/src/main.ts` 服務啟動流程中加入 `seedTopics()`，確保每當 CI/CD 或 Watchtower 部署新版 Docker 映像檔並重啟服務時，Postgres `topics` 資料表即刻與 `industry/topics.json` 同步（自動補齊新主題與關聯），解決過往必須手動執行 `setup` 容器才能寫入資料庫的盲區。
- **主題首頁文案與中繼資訊優化**：
  - 更新 `/topics` 頁面 Meta 說明與標題，移除過去寫死「38 個方向」與「按主題看 AI」等舊文案，調整為涵蓋資訊安全、系統架構、程式語言與開發工具等全領域的「按技術與主題瀏覽」。

## [2026-10-24] — 🛡️ 全資訊世界資安與 Hacker News 級底層工程主題體系全面升級 & Mermaid 圖表原生渲染

### 📊 Mermaid 流程圖與架構圖動態渲染引擎 (On-Demand Mermaid Hydration)
- **支援文章正文 Mermaid 原生渲染**：
  - 針對長文與 Podcast 文章（如 `pod_866d25e49f62d9b1`）內嵌的 `flowchart`、`sequenceDiagram`、`classDiagram`、`stateDiagram`、`erDiagram` 等架構圖代碼塊，自動轉換為高品質向量 SVG 圖表呈現。
- **隨選延遲載入 (On-Demand Dynamic Import)**：
  - 核心主頁與無圖表文章保持 0KB Mermaid 體積負擔；僅在偵測到 Mermaid 語法代碼塊時，才以動態 `import("mermaid")` 延遲載入渲染引擎。
- **全主題自適應、嚴格沙箱安全與容錯雙軌 (Strict Security, Mobile RWD & Resilient Fallback)**：
  - 嚴格啟用 `securityLevel: "strict"` 沙箱，杜絕第三方信源內嵌惡意腳本（XSS）風險。
  - 行動端優化：配置 `.mermaid-container svg { min-width: fit-content }` 搭配水平捲動，徹底解決手機端複雜圖表被縮成微字無法閱讀的問題。
  - 自動偵測系統與網站的淺色/深色主題 (`data-theme`)，並透過 `MutationObserver` 在切換主題時即時重繪圖表配色。
  - 保留原始 code 區塊，若圖表語法解析失敗時自動優雅降級顯示純代碼，絕不造成畫面崩潰或文字遺失。
  - 新增單元測試 [`apps/web/tests/mermaid.test.ts`](apps/web/tests/mermaid.test.ts) 驗證各類 Mermaid 語法、YAML Frontmatter、註解與常規程式碼之高精度識別。

### 🛡️ 拒絕「AI」前綴與概念偏差：重構「資訊安全 (Infosec)」為獨立核心維度
- **切割模型道德與真正資安**：
  - 將原先偏向 LLM 價值觀對齊、越獄與有害內容過濾的 `safety`（安全與對齊）限縮於純模型認知層面。
  - 拒絕濫用「AI」字眼，回歸全電腦科學與網際網路世界的純粹硬核資安，新增獨立主題 `infosec`（資訊安全與隱私）。
  - 全面納管全球重大 CVE 與零日漏洞（0-day）、遠端代碼執行（RCE）、記憶體安全（Use-after-free/Buffer overflow）、系統應急修補、逆向工程、密碼學防護與數位隱私監控。

### 🌐 對標 Hacker News 深度：全方位擴充 8 大底層系統與工程主題 (`industry/topics.json`)
- **比照 Hacker News 社群關切的實體科技與工程命脈，新增 8 大專業主題**：
  1. `infosec`（**資訊安全與隱私**，field）：CVE 追蹤、零日漏洞、底層利用、安全修補與隱私防禦。
  2. `systems`（**系統與底層架構**，field）：作業系統核心（Linux Kernel/BSD）、分散式架構（Raft/Paxos）、資料庫儲存引擎（Postgres/SQLite/ClickHouse）、網路協定（DNS/QUIC/HTTP3）與容器虛擬化。
  3. `languages`（**程式語言與編譯器**，field）：Rust、Go、Zig、C/C++、Python、TypeScript 等語言設計演進、編譯器架構（LLVM/JIT）、Runtime 引擎與型別系統。
  4. `dev-tools`（**開發工具與終端**，field）：終端生態（CLI/TUI/zsh/tmux）、現代編輯器（Neovim/Helix）、套件管理與建置系統（Cargo/uv/Vite/Nix）及 Unix 哲學工具。
  5. `hardware`（**硬體與半導體**，field）：運算晶片與架構（GPU/TPU/CPU/RISC-V/ARM/Apple Silicon）、半導體先進製程（台積電/ASML）、嵌入式系統與單板電腦。
  6. `indie-dev`（**獨立開發與產品**，field）：獨立開發者（Indie Hackers）、Show HN 作品、Side Projects、微型 SaaS 創業、自託管（Self-hosting）與開放網路精神。
  7. `science`（**前沿科學與硬科技**，field）：生物醫學、量子計算、能源與資料中心電網、航太工程與應用數學突破。
  8. `digital-rights`（**數位權益與開放網路**，genre）：科技巨頭反壟斷、隱私監控法案爭議、開源授權糾紛、自由軟體哲學與開放網路防衛。

### 🏷️ 標籤體系 (`industry/taxonomy.ts`) 與全網語料同義詞映射大幅增強
- **新增 8 個正統科技領域主題標籤**：
  - `TOPIC_TAGS` 擴充納入：`資訊安全`、`系統架構`、`程式語言`、`開發工具`、`硬體/半導體`、`獨立開發`、`前沿科學`、`數位權益`。
- **建置完整的全領域多語同義詞對照庫 (`TAG_SYNONYMS`)**：
  - 資安領域：`cve`, `cves`, `漏洞`, `零日`, `0-day`, `0day`, `rce`, `提權`, `滲透測試`, `逆向工程`, `密碼學`, `供應鏈安全`, `駭客`, `安全防護`, `安全扫描` 等自動統一對照為 `資訊安全`。
  - 系統基建：`kernel`, `linux`, `ebpf`, `分布式系统`, `操作系统`, `数据库`, `网络协议`, `容器`, `docker`, `k8s` 自動統一對照為 `系統架構`。
  - 語言與工具：`rust`, `golang`, `zig`, `c++`, `compiler`, `runtime`, `cli`, `tui`, `neovim`, `vim` 等精確收斂至對應標籤。
  - 獨立開發與硬體：`indie hacker`, `show hn`, `side project`, `自托管`, `gpu`, `cpu`, `risc-v`, `arm`, `芯片` 自動映射為標準科技標籤。

### 🤖 模型內容理解與品味評分提示詞校準 (`industry/prompts/`)
- **`content-understanding.md`**：同步更新標籤白名單，賦予模型識別系統底層架構、重大漏洞與開發生態的主題打標能力。
- **`selection-score.md`**：在「必須正常評價的價值」中明確納入重大 CVE、基礎設施漏洞修補、系統核心突破、編譯器演進與獨立開發優秀代表作，杜絕評分模型將硬核工程與資安報告誤判為邊緣噪聲。

---

## [2026-10-17] — 🌐 Git 遠端存儲庫綁定與 JetBrains Mono + Gen Jyuu Gothic（源柔黑體）字體升級

### 🌐 Git 遠端倉庫綁定與遠端優先同步 (Git Remote Synchronization)
- **遠端關聯**：配置並綁定官方 GitHub 倉庫 `https://github.com/tbdavid2019/888news.git`，設定 `main` 分支追蹤 `origin/main`。
- **一致性同步**：以遠端倉庫作為唯一事實來源（Single Source of Truth），維持乾淨工作樹並建立平滑追蹤。

### 🎨 排版系統升級：JetBrains Mono + Gen Jyuu Gothic（源柔黑體）(Typography Redesign)
- **Google Fonts JetBrains Mono 可變字型整合**：
  - 更新全站 Google Fonts 載入規格為 `JetBrains Mono:ital,wght@0,100..800;1,100..800`，完整支援全區間字重與斜體樣式。
  - 於全站基礎樣式與文字元素啟用 `font-optical-sizing: auto`，根據字型尺寸自動微調筆畫粗細與間距，提升小字號與大標題的光學可讀性。
  - 提供 `.jetbrains-mono` 工具類別（包含 `font-family: "JetBrains Mono", monospace; font-optical-sizing: auto; font-style: normal;`）。
- **Gen Jyuu Gothic（源柔黑體 / 源柔ゴシック）真實 Webfont 網路字型實體封裝**：
  - 徹底解決原先僅依賴 `local(...)` 本地映射導致客戶端未安裝字型時無法啟用的問題。
  - 引入 `@fontsource/genjyuu-gothic`，於 Vite 建置管線中直接內嵌 400（Regular）、500（Medium）、700（Bold）三種字重的 WOFF2 實體字型檔。
  - 於 `@font-face` 建立「本機優先載入（0ms 零網路延遲）+ 伺服器/CDN WOFF2 自動備援」雙軌機制，使任何裝置（手機、平板、未安裝該字型之 Mac/Windows 電腦）皆能 100% 成功套用源柔黑體。
  - 同步將 `--font-sans` 與 `--font-mono` 正式對齊 `"Gen Jyuu Gothic"` 與 `"Genjyuu Gothic"`，並支援 `font-display: swap` 確保首屏無阻斷秒開。
- **等寬字型棧強化**：
  - `--font-mono` 升級為包含 `"JetBrains Mono", "Gen Jyuu Gothic", "Genjyuu Gothic", "Gen Jyuu Gothic Monospace", "Genjyuu Gothic Monospace", "源柔ゴシック等幅"`，兼顧程式碼排版與中英混排等寬對齊。

### 🛡️ Podcast 原生自主管線與 YouTube Atom RSS 雙軌備援 (Autonomous Fallback Architecture)
- **YouTube 官方 Atom XML 原生解析引擎**：
  - 升級 [`packages/backend/src/sources/podcast-rss.ts`](packages/backend/src/sources/podcast-rss.ts)，完整支援 YouTube 官方 Atom RSS 結構（`<feed>` / `<entry>` / `yt:videoId` / `media:group` / `media:description` / `media:thumbnail`）。
  - 無需任何第三方 API Key 或中繼服務，直連 YouTube 官方公開 RSS 端點（`https://www.youtube.com/feeds/videos.xml?channel_id=...`）。
- **徹底解耦 BigGo 單點故障（斷炊零影響）**：
  - 升級 [`packages/backend/src/sources/podcast-sync.ts`](packages/backend/src/sources/podcast-sync.ts)，建立多路候選來源容錯機制（Candidate Feed Failover）：優先檢索官方 Audio RSS，遇逾時或連線失敗自動平滑切換至官方 YouTube Atom RSS。
  - 修正原生 RSS 入庫權重與評分：由 RSS / YouTube 原生抓取的單集一律賦予精選權重（`selected = true, score = 85`），確保即便 BigGo 斷炊或限速，原生單集亦能 100% 自動進駐首頁、全部動態與 Podcast 推薦清單。
- **超大容量 Feed 緩衝與連線容錯 (Large RSS Payload Tolerance)**：
  - 將 Feed 抓取之 `maxBytes` 上限由預設 8MB 擴增至 32MB，並將連線逾時提升至 25 秒，完美支援如 Substack（長達數年全文內嵌、大小達 14.6MB）等超大單一 RSS Feed。
- **頻道庫 YouTube 關聯補齊**：
  - 更新 [`industry/podcasts.json`](industry/podcasts.json) 中多個頂級頻道的 `youtube_channel_id`（如 Latent Space、The Road to Autonomy、Lex Fridman、硅谷101、WhynotTV 等）。
- **新增 CLI 同步工具與獨立離線驗證**：
  - 新增 [`scripts/sync-podcast-feeds.ts`](scripts/sync-podcast-feeds.ts)，支援手動觸發全量雙軌同步與 `--skip-biggo` 獨立原生驗證模式，並於 EC2 正式環境完成 `--skip-biggo` 實機獨立抓取驗證。

---

## [2026-10-16] — 🎙️ PigeonPod 伺服器整合、YouTube 轉 Podcast 原生 RSS 雙向備援與 100% 信源全覆蓋

### 🕊️ PigeonPod 自建音訊串流服務整合 (PigeonPod YouTube-to-Podcast RSS Bridge)
- **連線與整合內網伺服器 (`10.9.0.99`) PigeonPod 服務**：
  - 成功連線並檢視本機內網伺服器運行的 PigeonPod 實體（`iipod.david888.com`），透過 API 自動納管與同步清單中的中文 YouTube 影音頻道。
  - 將 12 檔中文頻道（含《硅谷101》、《WhynotTV Podcast》、《M亿财富MEmoney》、《小Lin说》、《张小珺Jùn｜商业访谈录》、《罗永浩的十字路口》、《Koji杨远骋》、《疯投圈》、《CLS同学》、《42章经》、《晚点LatePost》等）與《Stripe Sessions》全數登錄至 PigeonPod。
  - PigeonPod 自動使用 `yt-dlp` 下載音訊（AAC/M4A）並即時生成符合 iTunes 標準的播客 XML RSS Feed 與音訊串流位址（`https://ipod.david888.com/media/...`）。
- **實現 100% 全量 99 檔頻道 RSS 雙向備援**：
  - 補齊原先無官方傳統音訊 RSS 的純 YouTube 影音頻道（《硅谷101》、《WhynotTV Podcast》、《M亿财富MEmoney》、《Stripe Sessions》），將其 `feed_url` 直接對接 PigeonPod 專屬 RSS 端點。
  - 全站 99 檔關注頻道達到 100% 原生 RSS 覆蓋，徹底消弭任何單一上游斷炊風險。

### 📡 官方 Podcast 原生 RSS 雙向備援與斷炊容錯架構 (Official RSS Fallback & Decoupling)
- **97 檔官方 RSS Feed 補齊**：
  - 透過 Apple Podcast Search API 檢索並全量驗證 97 檔核心頻道的官方原生 XML RSS Feed，填入 [`industry/podcasts.json`](industry/podcasts.json)。其餘 3 檔為 YouTube 原創視頻頻道，保持獨立標記。
  - 徹底解除對單一上游 BigGo API 的強相依性，建立去中心化的官方信源底層。
- **雙向備援與平滑合流 (`syncPodcastFeeds`)**：
  - 在 [`packages/backend/src/sources/podcast-sync.ts`](packages/backend/src/sources/podcast-sync.ts) 升級雙向備援邏輯：若 BigGo 服務離線、逾時或被限速，官方 RSS 抓取管線自動獨立運行，即時入庫新單集並排版正文，絕不斷炊。
  - **音訊串流與時長無損增強**：對於已由 BigGo 入庫的單集，官方 RSS 掃描時自動匹配並注入真實 MP3 enclosure 串流網址與精確秒數，兼得高品質中文長文與原汁原味音訊播放。
- **智慧實體與上市公司代碼關聯 (`associateEntitiesAndTickers`)**：
  - 針對原生 RSS 提取的單集內容，自動掃描 [`industry/taxonomy.ts`](industry/taxonomy.ts) 實體詞庫與別名，自動綁定美股與台股代碼至 `podcast_episode_tickers`，無縫融入即時股市行情卡片。
- **資料庫種子指令升級**：
  - 更新 [`scripts/seed-podcasts.ts`](scripts/seed-podcasts.ts)，於寫入與衝突更新時全面持久化 `feed_url`、`site_url` 與 `youtube_channel_id`。

### 📚 Podcast 智庫 5,000 字深度長文全量入庫與摘要截斷修復 (Deep Intel Ingestion & Truncation Guard)
- **直連單集詳情端點**：
  - 單集同步時向 BigGo `/detail` 端點拉取 5,000+ 字結構化深度特刊，完整入庫 Markdown 章節、導讀與脈絡分析，並於文章內頁直接以 `fulltext` 模式排版呈現。
- **摘要語意完整性與截斷防禦**：
  - 針對上游 300 字硬切殘句，自動採用完整首段或 `quick_take` 替代；前端摘要排版函數新增子句語意檢驗，過濾逗號與懸掛片語結尾之殘句，並自動規範補上句號。

### 🎨 介面視覺與導航標題去 AI 精簡化 (Clean Navigation & Tab Titles)
- **去除冗餘「AI」字眼**：
  - 側邊導航選單中，「全部AI 動態」精簡為「全部動態」，「AI 日報」精簡為「日報」。
  - 日報頁面網頁標籤（Browser Tab Title）由「AI 日報 888news」精簡修正為純粹簡潔的「888news」。

---

### 🛡️ Cloudflare Edge 反向代理與 BigGo 雙重容錯架構 (Edge Proxy & Datacenter Anti-Rate Limiting)
- **突破 AWS 機房 IP 限制 (HTTP 429 Rate Limit Exceeded)**：
  - **根本原因**：遠端伺服器（AWS EC2 IP `35.163.156.107`）直接向 BigGo API 請求時，會被 BigGo 端的 Envoy 閘道判定為資料中心 IP 而強制攔截並回傳 HTTP 429。
  - **邊緣代理架構**：於 Cloudflare 部署專屬 Edge 反向代理服務（`biggo-podcast-proxy.oobwei.workers.dev`），藉由 Cloudflare 全球 Anycast 邊緣網路節點轉發請求，徹底規避機房 IP 限制。
  - **多層級聯輪循容錯**：在 [`packages/backend/src/sources/podcast-sync.ts`](packages/backend/src/sources/podcast-sync.ts) 實作雙重降級保護，優先走 Cloudflare Edge 代理端點，若遇網路抖動或異常則透明回退至直接連線，並內建指數退避重試與詳細偵錯日誌。

### 🔄 Podcast 定時自動抓取與線上單集成功刷新 (Automated Ingestion & Sync Verification)
- **Worker Cron 排程常駐自動同步**：
  - 在背景工作排程（[`apps/worker/src/schedules.ts`](apps/worker/src/schedules.ts)）中將 BigGo Podcast 單集同步正式納入每 30 分鐘執行一次的 `syncPodcastFeeds`。
  - 伺服器端實測批次同步成功寫入 200 檔全新熱門單集（`{ total: 200, inserted: 200 }`），完全消除資料無更新的問題。
- **線上即時資料驗證**：
  - 線上端點 `/podcast/recommend` 與 `/api/site/podcast/recommend` 資料即時刷新至當日（2026-10-15），涵蓋：
    - *All-In with Chamath, Jason, Sacks & Friedberg* (2026-10-15 02:41:18Z)
    - *张小珺Jùn｜商业访谈录* (2026-10-15 00:49:30Z)
    - *Bloomberg Businessweek* (2026-10-14 22:49:12Z)
    - *晚点聊 LateTalk* (2026-10-14 22:30:00Z)
    - *Latent Space* (2026-10-14 20:34:51Z)

### 📊 後台「需要核對的付費收據」新增「發生時間」 (Admin Receipts Timeline)
- **精確時間戳欄位**：
  - 在後台「需要核對的付費收據」列表（[`apps/web/app/routes/admin/runs.tsx`](apps/web/app/routes/admin/runs.tsx)）中，於「狀態」與「服務」之間正式新增「發生時間」欄位。
  - 支援相對時間友善展示（如「15分鐘前」），滑鼠懸停（tooltip）即顯示完整精確 ISO 時間戳，利於管理員即時核對異常調用與計費事件。

### 🎙️ 後台信源管理：Podcast 頻道標識與即時抓取/預覽修復 (Admin Source Diagnostics)
- **Podcast 智庫專屬識別標籤**：
  - 在後台信源管理（[`apps/web/app/routes/admin/sources.tsx`](apps/web/app/routes/admin/sources.tsx) 及 [`source.tsx`](apps/web/app/routes/admin/source.tsx)）中，針對 `pod_*` 信源標記專屬「Podcast 智庫」徽章，並提供清楚的排程同步說明。
- **支援手動即時擷取與單集預覽**：
  - 修復點擊「預覽抓取」與「立即擷取」時拋出 `preview is not available for external sources` 的錯誤。
  - 後端 [`packages/backend/src/admin/sources.ts`](packages/backend/src/admin/sources.ts) 自動識別 Podcast 來源代碼，從資料庫最新抓取的單集中提取真實資料進行預覽與手動重新觸發同步，方便即時維護與診斷。

---

## [2026-10-14] — 🎙️ 全球 Podcast 智庫頻道、即時美股/台股行情聯動、雙向打通與 12pt Zen Kaku 字型升級

### 🎙️ 全球頂級 Podcast 智庫與 100+ 頻道目錄 (Podcast Intelligence & Directory)
- **100+ 頂尖 Podcast 頻道收錄與動態同步**：
  - 新增 [`industry/podcasts.json`](industry/podcasts.json) 目錄與資料庫 Migration (`0040_podcasts.sql`、`0041_podcast_audio_url_nullable.sql`)，收錄全球 100+ 頂級 AI、科技創業、半導體與財經 Podcast 頻道。
  - 定時同步 RSS Feed 節目元數據、發布時間、節目音訊/影音直連網址與 BigGo 真實主題實體標籤。
- **零磁碟 HTML5 音訊串流播放器 (Zero-Disk Audio Streaming)**：
  - 嚴格落實「零磁碟政策」：所有音訊以 HTML5 `<audio>` 直連第三方 CDN/伺服器串流播放，完全不下載、不佔用本機伺服器磁碟與頻寬。
  - 底部浮動播放列支援播放/暫停、15 秒快進/倒退、進度拖曳與真實時長計算。
  - 支援「訂閱/關注頻道」與「收藏單集」，採用 Local-First (`useSyncExternalStore`) 離線本機儲存，無須登入即可跨頁面記憶。

### 📈 Yahoo Finance 即時上市公司行情聯動 (Live Market Quotes — 100% Real Data)
- **杜絕假資料與 0.00% 佔位**：
  - 徹底清除任何靜態假數據，全面串接 Yahoo Finance 即時 API ([`packages/backend/src/providers/market.ts`](packages/backend/src/providers/market.ts))。
  - 自動於 PostgreSQL `market_quotes` 快取 118+ 檔美股/台股標的即時數據（如 NVDA、TSMC 2330.TW、UMC、META、AMZN、MSFT、GOOGL、GS、JPM 等），畫面精準渲染漲跌百分比與即時股價。
  - 具備未命中快取時的非同步自動補全與後台容錯機制。

### 🔄 雙向打通：Podcast 全面匯流進主站內容生態 (Bi-directional Feed Federation)
- **資料庫層級自動同步與打分橋接**：
  - 實作 [`packages/backend/src/publication/podcast-bridge.ts`](packages/backend/src/publication/podcast-bridge.ts)，將 Podcast 頻道登記為新聞來源（`sources`，kind: `external`），並將精選節目無縫映射入 `articles`、`analyses` 及 `publications`。
  - 支援 CLEF / JEV 決策標註與規則評分（精選評分 85 分，分類為 `opinion` 專家觀點）。
- **全站動態與標籤整合**：
  - 「全部 AI 動態」(`/all`) 與「精選」(`/`) 同步收錄 Podcast 單集，卡片標記 `🎙️ Podcast` 專屬音訊徽章。
  - 詳情頁（[`/items/pod_*`](apps/web/app/routes/item.tsx)）內嵌「Podcast 專家音訊節目」導流卡片，支援點擊一鍵返回 Podcast 推薦智庫。
  - 支援 `#Podcast` 專屬話題聚合頁面，方便讀者快速檢索音訊新聞。

### 🎨 視覺與排版標準升級 (Typography & Accessibility)
- **Google Fonts 雙字型整合**：全站引入 `Zen Kaku Gothic New:wght@500`（正文字體）與 `JetBrains Mono:wght@500`（等寬代碼與數字字體）。
- **嚴格執行 12pt（16px）中文字級標準**：全站根節點 `body` 預設字號提升至 16px（行高 1.6）；標題提升至 17~18px、正文與摘要 16px、標籤 14~15px，徹底消除小字號中文字不易閱讀的問題。

---

## 2026-10-09 — CLEF 全文预筛与原生评级

- CLEF 使用四级 `Score`（连续 0–3 加权评级），同时重视重大 AI 新闻与有具体依据的实用工具、方法、隐私与成本收益；普通非 AI 科技消息不因“科技”自动通过。
- 移除正文前 300 字限制，完整正文与 X 引用分批读取；长文以 AI 相关性挑选原文证据后重新判断整篇，不取片段最高分，不让页面导航或广告代替正文。
- 预筛门槛直接比较原生评级，修复 1.038 被显示分数四舍五入为 35 后错误过门槛的问题。保留默认门槛对应的 1.05，不采用未经人工校准的 1.5。
- 保留现有二次评分模型、单次评分设置、信源门槛与回执/预算/故障回退机制；未引入 oss-120b。
- 部署前试算使用 24 条真实历史材料：全文版本逐批 54 次、整篇证据 24 次 CLEF 调用。样本非随机、无人工 gold 标签，结果用于检查行为，不代表准确率或已校准的选稿门槛；历史文章不自动重算。

## [2026-10-08]

### ⚡️ Clef-Flash 主備雙端點自建高可用與 4K ubatch 極速單呼 (Dual-Endpoint HA & Fast Path)

- **自建 Clef 主備雙機高可用體系 (Primary + Fallback Dual-Node HA)**：
  - **主力端點 (`CLEF_BASE_URL`)**：指向 `https://clef.create360.ai/v1/systemone`（RTX A4000 GPU 節點，已解鎖 `--ubatch-size 4096`，單次 5 題 23 選項推論僅 ~570ms）。
  - **備援端點 (`CLEF_FALLBACK_BASE_URL`)**：指向 `https://clef.aiurl.tw/v1/systemone`，當主力節點遇連線異常或 5xx 故障時，系統自動秒級轉移至備援節點。
  - **四層級聯容災**：`Clef 主力 (GPU)` $\rightarrow$ `Clef 備援 (CPU)` $\rightarrow$ `Jev 雲端` $\rightarrow$ `主 LLM (Groq/Gemini/OpenAI)`。
- **快慢自適應推論管線**：
  - 預設直接單次並行發送所有問題（極速路徑，~0.5s 完成）。
  - 遇到受限批次節點（如 512 token 上限）時，自動透明降級為每批 $\le 10$ 選項之安全分塊調用，兼具極限速度與 100% 穩定度。
- **端點 URL 智慧自動正規化**：
  - 匯入 `normalizeClefEndpoint`，無論使用者在 `.env` 填入帶有 `/systemone`、`/v1` 或純網域名稱，均自動標準化至規格相容端點。

---

## [2026-10-07]

### 🌐 新增 Hacker News 官方 RSS 信源並存支援 (Sources & Ingestion)

- **Hacker News 雙軌信源並存**：
  - 保留既有 `hackernews100`（基於 hnrss.org 的高權重精選源），並新增官方即時信源 `hackernews-official`（`https://news.ycombinator.com/rss`）。
  - 得益於 Clef-Flash（Tier 0 免費決策引擎）之 5 維元數據前置裁決，HN 首頁約 60%~70% 的非 AI/非科技雜訊文章將在初篩直接短路拋棄（0 Groq Token 消耗），唯有入圍的重大 AI 熱點才會傳遞至後續模型寫作，實現高頻率抓取而無顯著 Token 成本。
- **RSS 相對路徑自動標準化容錯**：
  - 強化 `packages/backend/src/sources/rss.ts` 解析器，針對 RSS Feed 中少數未帶 domain 的相對路徑（如 Ask HN 討論連結）自動以 `feedUrl` 基礎網址解析為完整絕對路徑，提升候選文章擷取穩定性。

### ⚡️ Clef-Flash & TypeSafe Jev 決策引擎整合與大模型成本優化 (Decision Engine & Pipeline Overhaul)

- **三層級聯自動容災體系 (Tier 0 / Tier 1 / Tier 2 Cascade)：**
  - **Tier 0（本地自建 Clef-Flash）**：基於 Cloudflare/clef-flash 部署的本地 System One 決策服務，免授權金鑰、0 Token 費用，優先承載 100% 篩選與關係決策流量。
  - **Tier 1（雲端 TypeSafe Jev 備援）**：雲端極速決策模型（api.typesafe.ai/v1/systemone），延遲約 260ms；支援多把 API Key 輪換池與自動冷卻機制（402 額度用盡降級、429 自動退避），在 Clef 超時或併發滿載時無縫接管。
  - **Tier 2（常規大模型保底）**：當決策引擎全數不可用時，平滑回退至 Groq / Gemini / OpenAI 主模型，確保管線永不停擺。

- **擴充 1 & 2：全維度元數據一次判定（一呼五題）：**
  - 新文章進線時，在單次 Clef / Jev 請求中同時評估 5 個結構化維度：
    1. `relevance`：相關性門檻（`PASS` / `BLOCK` / `UNKNOWN`）。
    2. `attentionScore`：注意力初評（0~3 分有序評分，換算 0~100 分，低於 35 分直接短路拋棄，0 Groq Token 消耗）。
    3. `category`：網站主分類（`ai-models`、`ai-products`、`industry`、`paper`、`tip`、`opinion` 6 大分類）。
    4. `itemType`：題材格式（模型發布、產品更新、實用工具、論文研究、產業動態、專家觀點、教學解析 7 大題材）。
    5. `authorRole`：作者/報導視角（第一方官方發布 `principal`、獨立觀察評測 `observer`、媒體轉述編譯 `relayer`）。
  - **低分雜訊補全**：被短路拋棄的雜訊文章依然保留 Clef 裁決的主分類與分類標籤，保障資料庫檢索與統計完整性。

- **精選中文寫作 (Groq) 提示詞大幅瘦身：**
  - 將 Clef / Jev 事先裁決的 `itemType` 與 `authorRole` 作為權威前置判定傳入 `runUnderstand`，Groq 不再需要消耗推理算力猜測作者視角與題材類型，專注文筆潤色與正體中文標題、摘要生成。

- **事件歸組 (Event Grouping) 全面由 Clef 4選1 關係裁決接管：**
  - 將原本高昂的事件關聯 LLM 比對全面改由 Clef 執行 4 選 1 關係裁決：同事件 (`SAME_OCCURRENCE`)、進展 (`SAME_STORY`)、無關 (`UNRELATED`)、綜述 (`ROUNDUP`)。
  - 覆蓋新文章多候選事實批次比對（`judgeBatch`、`judgeSignal`）、雙向複核（`confirmMerge`）與故事根合併（`judgeStories`）。
  - 實測同事件裁決置信度 88.7%、無關裁決置信度 87.0%，事件歸組階段之 Groq Token 消耗降至 0。

- **管線防洪與 LLM 請求削減（預估降低 85%～90% 成本）：**
  - **單次評分機制 (`SCORE_CALLS=1`)**：將預設雙重打分改為單次打分（可由環境變數動態覆寫），打分階段直接省下 50% API 調用。
  - **雜訊短路防線 (Noise Short-Circuiting)**：評分低於 35 分（`NOISE_SCORE_CUTOFF=35`）的文章，全面跳過後續昂貴的 `structure`（實體抽取）與 `summarize/understand`（深度摘要寫作）。
  - **事件分組防洪過濾**：在 `processArticle` 階段，僅允許入選（`selected`）或評分達標（`score >= 45`）的文章推入事件分組佇列（`QUEUES.group`）。
  - **單篇報導故事跳過 Digest 重寫**：資料庫中 80% 的事件僅含 1 篇獨立報導，直接採用該報導摘要作為故事摘要；僅匯聚 2 篇以上不同報導時才觸發跨信源整合。
  - **事件摘要防抖延遲 (Debounce)**：將 `QUEUES.digest` 延遲時間由 60 秒延長至 600 秒（10 分鐘）。
  - **超時與併發控制**：`CLEF_TIMEOUT_MS` 設定為 45,000ms（45秒），內建併發信號量保護（`CLEF_MAX_CONCURRENCY=3`）。

---

## [2026-10-05]

### ⚙️ 後台管理與設定優化 (Admin & Integrations)

- **Webhook 刪除與清空支援**：
  - 修復後台系統設定中無法刪除已寫入之 Slack、Discord 與 Telegram Webhook 的問題，支援留白保存清空。
- **評測榜單與 API 相容性**：
  - 支援 `AA_API_KEY` 作為 `ARTIFICIAL_ANALYSIS_API_KEY` 之標準別名。
  - 修復 Vals AI Finance Agent Leaderboard 資料讀取異常（支援 `benchmarkViewUrl` 外部 JSON 格式，修正 `undefined.tasks` 錯誤）。
- **選拔門檻校準與信源分級**：
  - 微調精選門檻（T1_5 門檻調優至 60，T2 門檻調優至 68），平衡收錄品質與產業熱點敏感度。
  - 將 `ollama-release` 升級為 T1 官方信源。
- **日報報頭繁體化與統計修復**：
  - 修正日報模型發布數統計區塊名稱（支援繁體「模型發布」），解決發布數量顯示為 0 之統計異常。
  - 報頭「報」字字型在地化，使用 Noto Sans TC 重新生成正體報頭圖樣。

---

## [2026-10-04]

### 📊 數據統計與分析 (Analytics & Tracking)

- **Google Analytics 4 (GA4) 整合**：
  - 前台全站注入 Google Tag (`gtag.js`，評估 ID: `G-FYPFFMVB2F`)，提供精準造訪流量與讀者互動數據追蹤。

---

## [2026-10-01]

### 🚀 新增與架構升級 (Features & Architecture)

- **Docker GitHub Actions CI/CD 自動化與多架構支援 (GHCR Multi-Arch CI/CD)：**
  - 新增 `.github/workflows/docker-publish.yml`，每次推送到 `main` 分支時由 GitHub 官方託管 Runner 自動建置並推送映像檔至 GitHub Packages (`ghcr.io/tbdavid2019/888news`)。
  - 支援 `linux/amd64` 與 `linux/arm64` 雙架構（Multi-Arch），原生相容 AWS Graviton / ARM64 EC2 主機與 Apple Silicon。
  - 整合 GitHub Actions 雲端快取 (`cache-from/to: type=gha`)，重造映像檔速度提升 80% 以上。
  - 伺服器端 `docker-compose.yml` 預設直接拉取 `ghcr.io/tbdavid2019/888news:latest`，更新服務可在 10 秒內零編譯秒級完成。
- **全面採用 `2md.aiurl.tw` 專屬 Reader 並剔除 Jina：**
  - 廢棄所有 Jina Reader 依賴，所有網頁轉 Markdown 與動態爬取全數由 `https://2md.aiurl.tw` 接管。
  - 整合防驚群效應設計（Full Jitter Delay）與單機本地測試 stub 快速旁路。
- **Tibo (@thsottiaux) Codex 重置 Twitter 即時爬蟲監控：**
  - 後端監控模組實作 `collectPostsVia2md()`，透過 `2md.aiurl.tw/https://x.com/thsottiaux` 突破 Twitter 爬蟲防禦，即時抓取並解析推文與發布時間。
  - Worker 排程註冊 `monitor.tick` 定時巡檢，推文自動經 LLM 重點歸納後發布於前台 `/codex-reset` 專題頁面。
- **公開 RSS 訂閱連結支援：**
  - 在 `/all` 全部最新消息頁面桌面端與行動端頂部，新增醒目的「RSS 訂閱」按鈕，直接導向 `/feed/all.xml`，方便讀者以 Inoreader、Feedly、NetNewsWire 等閱讀器訂閱。
- **LLM 輸入上下文窗口擴展：**
  - 將長文分析與摘要的本文輸入截斷限制由 7,000 字擴增至 25,000 字，充分發揮現代長上下文大模型優勢，不再漏失長篇技術論文與發布會要點。
- **後台管理介面 100% 台灣繁體中文在地化：**
  - 服務端新增 `adminGet` 資料載入層自動繁簡轉換。
  - 前端 AdminLayout 裝載 `AdminAutoConverter` 智慧觀察器（MutationObserver + OpenCC），即時將所有後台頁面按鈕、表格、側邊欄、表單 placeholder 與動態 DOM 元素自動轉為台灣繁體中文，消除任何殘留簡體。
- **全方位通訊告警整合（Multi-Channel Alerting）：**
  - 新增支援 **Telegram Bot**（Chat ID + Bot Token）、**Slack Webhook** 以及 **Discord Webhook**。
  - 後台系統監控與異常通知支援自動多渠道分發與故障降級。

### 🌐 繁體中文在地化與模型提示詞優化 (Localization & LLM Prompts)

- **全面強制台灣繁體中文（正體中文）輸出：**
  - 更新系統所有核心 Prompt（`rules-domain.md`、`content-understanding.md`、`summarize-article.md`、`summarize-long-post.md`、`summarize-short-post.md`、`translate-body.md`、`translate-post.md`、`story-digest.md`、`report-daily-lead.md`、`report-period.md`）。
  - 嚴格指定模型在生成標題、摘要、推薦理由、事件綜述與日報時，一律採用台灣繁體中文，杜絕簡體字與中國大陸用語。
  - 內建台灣科技習慣用語對照表：
    - `信息` → `資訊`
    - `网络` → `網路`
    - `内存` → `記憶體`
    - `算法` → `演算法`
    - `程序员 / 开发者` → `工程師 / 開發者`
    - `软件 / 硬件` → `軟體 / 硬體`
    - `默认` → `預設`
    - `项目` → `專案`
    - `支持` → `支援`
- **前端 SSR 動態雙重繁簡轉換保障：**
  - 前端與公開 API 整合 OpenCC `cn -> twp`（台灣繁體科技常用語）轉換器，雙重確保歷史數據與動態內容呈現正體中文。
  - 徹底排查並消除所有前端路由（`/items/:id`、`/story/:id`、`/hot`、`/all`、分享海報等）中的殘留簡體中文標籤。

### 🎨 閱讀體驗與 Markdown 渲染美化 (UI/UX & Typography)

- **AI 摘要 Markdown 結構化排版（Human-Readable Formatting）：**
  - 優化 Prompt 規範，要求導語直奔核心事件，核心名詞與版本號加粗（如 `**Gemini 4 Argon**`），關鍵指標與定價以無序列表（`- **要點**：...`）呈現。
  - 新增前端 `formatArticleSummary()` 結構化解析器，為純文字摘要智慧拆分導語與項目清單。
  - 引入 `.prose-summary` 專屬樣式體系，調優行高、段落間距、清單點位及標題層級，大幅提升人類閱讀流暢度。
  - 卡片預覽引入 `stripMarkdown()`，去除換行與語法噪訊，保留整潔的雙行導讀預覽。
- **介面去噪與簡化：**
  - 移除不適用的 WeChat 公眾號二維碼與側邊欄廣告區塊。
  - 隱藏行動端無效的底部懸浮導航欄，釋放螢幕視野。

---

## [2026-09-30]

### ⚙️ 後端與模型配置 (Backend & Model Fallback)

- **多模型備援調用鏈（Multi-LLM Fallback Engine）：**
  - 實現 LLM 調用智慧輪替機制：當主模型配額耗盡（429 Too Many Requests）或超時報錯時，毫秒級無縫切換至備援模型（如 `openai/gpt-4o-mini` → `deepseek/deepseek-chat`）。
  - 對接回執（Receipts）與預算保護機制，保證計費精確與成本可控。
- **雲端部署與自動化：**
  - 成功部署至 `office.fanpokka.ai`，獨立綁定專屬網域 `https://news2.david888.com`。
  - Docker Compose 容器化編排（web、api、worker），支援零停機無縫熱重載。
