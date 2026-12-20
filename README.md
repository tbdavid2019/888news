# 888news

<p align="center">
  <b>全球科技與 AI 情報雷達 · 每日精選 · 多語系熱點聚合與自動簡報</b><br>
  Global AI & Tech Intelligence Radar with Multi-Language Support
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-AGPL--3.0-176b75?style=flat-square" alt="AGPL-3.0 License"></a>
  <img src="https://img.shields.io/badge/Node.js-26-176b75?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js 26">
  <img src="https://img.shields.io/badge/PostgreSQL-17-176b75?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL 17">
  <img src="https://img.shields.io/badge/Docker-Compose-176b75?style=flat-square&logo=docker&logoColor=white" alt="Docker Compose">
  <a href="https://github.com/tbdavid2019/888news"><img src="https://img.shields.io/badge/GitHub-tbdavid2019%2F888news-202a30?style=flat-square&logo=github" alt="GitHub Repository"></a>
</p>

<p align="center">
  <a href="#致謝原作者">致謝原作者</a> ·
  <a href="#核心特色">核心特色</a> ·
  <a href="#快速上手">快速上手</a> ·
  <a href="#架構與工作原理">工作原理</a> ·
  <a href="#環境變數配置">配置參數</a> ·
  <a href="#授權協議">授權協議</a>
</p>

<br>

---

---

## 致謝原作者與分支區隔 (Special Thanks & Differentiation)

**888news** 的核心架構與情報處理引擎深深受益於 **數字生命卡茲克** 所開創的 [AIHOT](https://github.com/KKKKhazix/AIHOT) 開源專案。在此由衷感謝原作者無私開源這套優秀的行業熱點框架，將自動化信源採集、多模型評分、事件向量聚類與日報生成的火種交到社群手中。

遵照開源規範與原作者聲明，**888news** 作為全新的獨立分支專案，在設計與工程層面進行了深度的**國際化與台灣在地化重構**，與原版做出明確區隔：

| 特性維度 | 原版 AIHOT | 888news（本專案分支） |
|---|---|---|
| **預設語系** | 簡體中文 (`zh-CN`) | **台灣繁體中文 (`zh-TW`)**，後端寫入前詞彙正規化 + 客戶端 OpenCC `twp` 自動轉換 |
| **計費與幣別** | 預設人民幣 (CNY ¥) | **預設新台幣 (TWD NT$) 並支援美元 (USD $)**（固定參考匯率顯示；後端仍保留 `USD/CNY` 快照換算） |
| **即時告警與廣播** | 僅支援飛書 (Feishu) | **Slack、Discord、Telegram、SMTP Email** 國際化即時告警與廣播（保留可選飛書） |
| **X (Twitter) 採集** | 必須付費訂閱 SocialData API | **整合 `2md` Universal Reader 叢集**，免 API Key 即可抓取 X 推文與全文 |
| **行動端與 PWA** | 一般響應式網頁 | **完整 PWA 化**，支援 Android / iOS Safari「加到主畫面」獨立安裝與離線快取 |
| **Docker 鏡像** | 需本機自行編譯 | **官方 GHCR 多架構預編譯映像檔** (`ghcr.io/tbdavid2019/888news`)，隨拉即跑 |
| **自動化部署** | 手動拉取更新 | **GitHub Actions 矩陣建置 + Watchtower** 無感自動輪詢熱更新 |
| **Podcast 智庫與上市公司行情** | 無 | **收錄 100 檔 Podcast、零磁碟串流播放器、聯動 Yahoo Finance 行情，並匯流全站動態** |
| **閱讀排版與字體規範** | 預設系統無襯線字體 | **`JetBrains Mono` 等寬優先 + `Genjyuu Gothic`（源柔黑體），CJK 字級下限 `13px`** |

---

## 這是什麼

**888news** 是一個能夠**自動盯住全球信源、用大模型篩選寫作、歸併多方報導為單一事件，並每日自動產出情報簡報**的現代化資訊雷達。

每天科技圈有成千上萬條資訊發布，但其中 90% 都是同質公關稿、轉述水文與瑣碎雜訊。888news 透過完整的流水線處理：
1. **盯住海量信源**：官方部落格、科技媒體、X / Twitter、GitHub Releases、研究機構等。
2. **預篩、評分與寫作管線**：透過 `chatJson` 直接執行預篩 (`runPrefilter`) → 0–100 評分 (`runScores`，低於 `NOISE_SCORE_CUTOFF` 雜訊短路過濾) → 結構化抽取 (`runStructure`) → 標題摘要與推薦理由寫作。
3. **事件聚類與熱度榜**：運用向量相似度與模型二次驗證，將多篇報導同一事件的內容歸組為單一事件，計算獨立討論源，真實反映熱點排行。
4. **全平台交付**：提供網頁、PWA 應用、深淺色切換、RSS 訂閱、RESTful OpenAPI、MCP (Model Context Protocol) 以及 `llms.txt`。

---

## 核心特色

### 🌐 1. 全方位多語系與台灣在地化 (Multi-Language & Localization)
- **繁 | EN | 简 平滑切換**：以台灣繁體中文（`zh-TW`）為核心，提供繁中、英文（`en`）、簡中（`zh-CN`）完整介面字典支援。
- **三層台灣用語根治（Prompt + 確定性詞彙守衛 + OpenCC 修補）**：結合純台灣正體中文提示詞（`rules-taiwan-zh.md`）、後端寫入前確定性正規化守衛 `normalizeTaiwanTerms`（自動轉換如 `上面級 → 上級火箭`、`助推器 → 推進器`、`數據庫 → 資料庫`、`服務器 → 伺服器`、`智慧體 → AI 助理` 等並避開程式碼與 URL），以及前端 OpenCC `tw-fixup` 防誤轉保護（修正 `系統／實例／連接器`），確保全站用語純正道地。
- **新台幣與美元切換**：預設顯示新台幣（TWD NT$），可切換為美元（USD $），使用固定參考換算係數（`format.ts`）呈現成本與定價。

### 📱 2. 完整 PWA 支援 (Progressive Web App)
- **原生 App 級安裝體驗**：完整配置 Web Manifest、Apple Mobile Web App Meta 標籤與高解析向量圖示。
- 在 Android Chrome / Edge 及 iPhone Safari 上點擊「加入主畫面」，即可安裝為獨立全螢幕 App。
- 內建 Service Worker (`/sw.js`)，支援核心靜態資源離線快取與網路優先導航策略。

### 🤖 3. 智慧情報管線、高可用多節點 Reader 叢集與白話寫作
- **六種信源相容**：支援 RSS / Atom、網頁列表 (Web List)、JSON API、X (Twitter)、微信公眾號及外部腳本推播。
- **高可用三節點 Universal Reader 叢集**：整合 `https://2md.aiurl.tw`、`https://create360.ai` 與 `https://2md.glsoft.ai`，支援 Round-Robin 負載分流、**100–400ms 防驚群隨機抖動（Jitter）**、**45 秒寬裕渲染逾時**、毒藥網址隔離熔斷器與自動故障轉移；當 RSS 偵測到中／英文截斷標記或本地 Readability 抓取不足 1,500 字時，自動切換由叢集補抓完整內文再送交評分與寫作，同時支援免金鑰抓取 X 推文。
- **「講給 10 歲小孩也聽得懂」白話寫作**：透過生活化白話提示詞重構，摒棄機器翻譯腔與論文流水帳，用「痛點 → 做法 → 關鍵例子與好處」寫出人人都讀得懂的導讀與推薦理由。

### 🔥 4. 事件歸組與真實熱點演算法
- **同一件事只看一次**：不論多少家媒體轉載、社群如何討論，同一事件彙整為一個主卡片，後續發展串聯在事件時間軸上。
- **防灌水熱度評分**：單一媒體發十篇僅計一次權重，結合 48 小時時間衰減演算法，精準呈現真正引起全網關注的重要趨勢。

### 🛡️ 5. 全球頂級 LLM 支援、6 槽位容災與熔斷防驚群 Fallback
- **廣泛服務商相容**：原生預設整合 Groq、Google Gemini、OpenAI 以及任何相容 OpenAI 的 API 端點，並支援後台動態設定（DB 覆寫搭配 30s TTL 快取）。
- **六槽位容災架構 (`Primary` + `Fallback 1–5`)**：遇到 Rate Limit (HTTP 429) 或 5xx 故障時自動依序降級，保障 24/7 流水線不停擺。
- **熔斷器 (Circuit Breaker) & 防驚群效應**：具備 `Retry-After` 上限（300s）、隨機抖動退避與併發限制信號量（含佇列上限），避免壓垮備援端點。

### ⚡ 6. AI 伴隨問答、讀者留言與多平台重置監控
- **AI 伴隨問答 (`AskCompanion`)**：支援站方預設每日免費額度與可折疊的進階 BYOK（自備 API 金鑰，僅存本機瀏覽器、經由 Worker 私有橋接 `ASK_WORKER_PORT` 串流轉發且零落盤）。
- **讀者留言（Garrul）與多平台重置監控**：支援文章與事件頁討論串，並同步追蹤 Codex、Antigravity、Claude、Grok 四大平台額度重置動態（`/resets`）。
- **OpenRouter 決策模型觀察榜**：`/leaderboard/decisions` 呈現分類調用份額與變化。

### 📡 7. 多渠道通知 (Slack / Discord / Telegram / SMTP Email)
- 全方位支援 **Slack**、**Discord**、**Telegram** 與 **SMTP Email**（強制 TLS / STARTTLS 保護憑證），並保留可選飛書。
- 系統告警與使用者提交之意見反饋均可非同步並行廣播至指定頻道；稽核紀錄會自動遮罩所有 API Key / Token / Webhook Secret。

### 🔌 8. 為 AI Agent 與開放生態而生
- **Model Context Protocol (MCP)**：內建 MCP Server，任何 AI Agent（如 Claude Desktop、Cursor、Cline）均可直接掛載為工具，呼叫最新情報與搜尋。
- **RSS 與 OpenAPI**：包含精選、全文、日報、主題分類多維度 RSS 與無須授權的唯讀 RESTful 介面。

### 🎙️ 9. 全球 Podcast 智庫頻道、零磁碟串流與上市公司即時行情 (Podcast Intelligence & Live Markets)
- **100+ 全球頂尖 Podcast 頻道收錄**：涵蓋科技、AI 創業、半導體與總體財經（包含 Lex Fridman、Acquired、Founders、Latent Space、Bloomberg、BG2 等），定時自動同步最新單集與音訊/影音直連。
- **零磁碟 HTML5 音訊串流播放器**：嚴格落實「零磁碟政策」，直接由客戶端串流遠端媒體，不下載、不佔用本機伺服器磁碟；支援 15 秒快進/倒退、浮動播放列、進度拖曳與時長計算。
- **Local-First 頻道關注與單集收藏**：採用 `useSyncExternalStore` 離線狀態管理，無須登入即可跨頁面記憶關注與收藏。
- **Yahoo Finance 上市公司行情聯動（100% 真實數據）**：徹底剔除假資料與 0.00% 佔位符，快取 118+ 檔美股/台股（如 NVDA、TSMC 2330.TW、UMC、META、AMZN、GOOGL、MSFT、GS、JPM 等）即時價格與漲跌百分比。
- **雙向生態打通**：Podcast 節目自動登記為正式信源，依中文標題/摘要完整性與評分規則（有完整中文內容預設 65 分，否則 58 分；門檻 ≥ 76 才進入精選）匯流至「全部動態」，並於單篇詳情頁內建專屬引流卡片。

### 📖 10. 頂級正體中文排版規範與雙字型整合 (Craft & Typography)
- **JetBrains Mono + Genjyuu Gothic（源柔黑體）雙字型整合**：`--font-sans` 以 `JetBrains Mono` 等寬優先搭配 `Genjyuu Gothic`（由 `@fontsource/genjyuu-gothic` 單一註冊），兼具鮮明等寬視覺與柔和中文可讀性。
- **CJK 可讀字級下限**：主內文採 `16px–18px` 閱讀尺度，並以 `--font-size-cjk-floor: 13px` 保障輔助資訊在行動裝置上的清晰度。

---

## 快速上手

### 系統需求
- [Docker](https://docs.docker.com/get-docker/) 與 Docker Compose
- Node.js 26+（後端原生執行 TypeScript，相容 24+）
- 一組大模型 API Key（OpenAI, Groq, Gemini, DeepSeek 等均可）

### 🚀 方式一：直接使用官方預編譯 Docker 映像檔（推薦）

本專案提供 GitHub Container Registry (GHCR) 官方預編譯多架構映像檔（原生支援 `linux/amd64` 與 `linux/arm64`）：
`ghcr.io/tbdavid2019/888news:latest`

你完全不需要在本機安裝 Node.js 或進行漫長編譯，直接拉取即可啟動：

```bash
# 1. 複製倉庫配置
git clone https://github.com/tbdavid2019/888news.git
cd 888news

# 2. 複製設定檔範本並填入你的大模型 API KEY
cp .env.example .env

# 3. 直接拉取預編譯鏡像並啟動所有容器
docker compose pull
docker compose up -d
```

啟動後即可造訪：
- 前端站點：<http://localhost:3000>
- 管理後台：<http://localhost:3000/admin>（預設管理密碼請見 `.env` 的 `ADMIN_PASSWORD`）

#### 🔄 搭配 Watchtower 實現全自動無感升級
本專案的 `docker-compose.yml` 內建專屬範圍的 Watchtower 自動更新服務。當專案發布新版本時，伺服器會自動偵測 GHCR 新鏡像、拉取並平滑重啟容器，無需手動維護：
```bash
docker compose up -d watchtower
```

---

### 🛠️ 方式二：從原始碼自行編譯啟動

```bash
# 1. 複製專案庫
git clone https://github.com/tbdavid2019/888news.git
cd 888news

# 2. 初始化環境設定檔
node scripts/init-env.ts --llm-key <你的大模型 API KEY>

# 3. 編譯並啟動所有容器服務（Web、API、Worker、PostgreSQL、Caddy）
docker compose up -d --build
```

---

## 環境變數配置

所有環境變數集中在 `.env`，主要常用參數如下：

| 變數名稱 | 說明 | 預設值 / 範例 |
|---|---|---|
| `SITE_URL` | 網站對外正式域名 | `http://localhost:3000` |
| `SITE_ICP` | 網站備案號（選填，若無備案保持為空即可） | `null` |
| `GITHUB_REPO_URL` | 開源專案 GitHub 倉庫連結 | `https://github.com/tbdavid2019/888news` |
| `ADMIN_PASSWORD` | 管理後台登入密碼 | 由 `init-env.ts` 隨機生成 |
| `DATABASE_URL` | PostgreSQL 連線字串 | `postgres://user:pass@127.0.0.1:5432/aihot` |
| **`LLM_API_KEY`** | 主要大模型 API 金鑰 | 自行填寫（OpenAI / Groq / Gemini 等） |
| **`LLM_BASE_URL`** | 主要大模型 API 端點 | `https://api.openai.com/v1` 等 |
| **`LLM_MODEL`** | 主要大模型名稱 | `gpt-4o-mini` / `deepseek-flash` 等 |
| **`LLM_FALLBACK_1_*`** | 第一級容災大模型配置（BaseURL, Key, Model） | 選填，故障時自動切換 |
| **`LLM_FALLBACK_2_*`** | 第二級容災大模型配置（BaseURL, Key, Model） | 選填，次級故障時切換 |
| **`READER_BASE_URLS`** | 多節點 Universal Reader 叢集（逗號分隔） | `https://2md.aiurl.tw,https://create360.ai,https://2md.glsoft.ai` |
| **`READER_TIMEOUT_MS`** | Reader 單節點請求逾時毫秒（防無頭渲染中斷） | `45000`（45 秒） |
| **`READER_COOLDOWN_MS`** | Reader 故障節點熔斷冷卻毫秒（另支援 HTTP 429 `Retry-After`） | `60000`（60 秒） |
| **`TURNSTILE_ENABLED`** | 啟用 Cloudflare Turnstile 人機驗證與防偽防護 | `true` |
| **`TURNSTILE_SITE_KEY`** | Cloudflare Turnstile Site Key (前端公開) | `0x4AAAAAAEvqf7unH6MrhIv2` |
| **`TURNSTILE_SECRET_KEY`** | Cloudflare Turnstile Secret Key (後端保密) | 自行填寫 |
| `TURNSTILE_HOSTNAMES` | 允許通過驗證的前端網域名稱清單 (逗號分隔) | `news2.david888.com,david888.com,localhost,127.0.0.1` |
| **`SLACK_WEBHOOK_URL`** | Slack 告警與反饋通知 Webhook URL | 選填 |
| **`DISCORD_WEBHOOK_URL`** | Discord 告警與反饋通知 Webhook URL | 選填 |
| **`TELEGRAM_BOT_TOKEN`** | Telegram Bot API Token | 選填 |
| **`TELEGRAM_CHAT_ID`** | Telegram 頻道 / 群組 Chat ID | 選填 |

> 💡 **使用者反饋 (Feedback) 與告警通知**  
> 使用者提交的反饋直接儲存於 PostgreSQL `feedback` 表，並即時透過 Webhook 同步推播至已啟用的 Slack、Discord、Telegram 頻道；若啟用飛書亦支援推播至內部群組。絕不傳送至任何第三方未知信箱。

---

## 自定義與客製化

要自訂信源或替換產業主題，只需編輯 [`industry/`](industry/) 目錄：

```text
industry/
├── site.ts          # 站名、品牌標語、首頁文案、GitHub 與 ICP 參數
├── taxonomy.ts      # 分類標籤、主題維度、上市公司股票代碼映射
├── podcasts.json    # 全球頂級 Podcast 智庫頻道目錄
├── topics.json      # 專題追蹤主題
├── sources.json     # 初始信源清單
├── prompts/         # 篩選評分標準、摘要撰寫、Podcast 解讀提示詞
├── selection.ts     # 入選門檻閥值
└── brand/           # Logo、圖示與視覺資產
```

---

## 技術棧

- **Runtime & Language**：Node.js 26（原生 ESM / TypeScript 執行，無編譯負擔，相容 24+）
- **Web 前端**：React Router (SSR) · Tailwind CSS
- **API 後端**：Fastify · OpenAPI
- **任務排程**：Worker Process · pg-boss 隊列
- **資料庫**：PostgreSQL 17
- **國際化**：自研 i18n 輕量架構 · OpenCC 繁簡轉換引擎
- **部署營運**：Docker Compose · Caddy 反向代理

---

## 授權協議

本專案基於 [GNU Affero General Public License v3.0 (AGPL-3.0)](LICENSE) 開源。  
字體、部分展示商標與信源標誌各有其版權所屬，詳見 [NOTICE](NOTICE)。
