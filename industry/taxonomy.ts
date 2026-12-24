// 这个行业的分类体系：类别、标签词表、公司（主体）名录，以及防止张冠李戴的身份词典。
// 模型按这里的词表打标签，主题页（topics.json）按标签归类，筛选栏按类别分组。
// 换行业时：类别的 key 会出现在网址里（/all?category=…），上线后就不要再改；标签和名录可以随时增减。

/**
 * 网页上的类别（筛选栏、卡片角标、RSS 分类订阅）。key 是网址和接口里的身份，上线后不要改。
 * section 是日报里的分节标题（几个类别可以共用一节，按这里的顺序排）；guide 告诉模型怎么归类。
 * 没归上类的资料在日报里放进第一个 key 为 industry 的类别所在的节（没有就放最后一节）。
 */
export const CATEGORIES = [
  { key: "ai-models", label: "模型", section: "模型發布/更新", guide: "新模型、模型版本、權重開放、模型能力與價格變化的發布與評測結果" },
  { key: "ai-products", label: "產品", section: "產品發布/更新", guide: "AI 產品、功能、應用、工具、API 與平台的發布和更新" },
  { key: "industry", label: "產業", section: "產業動態", guide: "公司經營、融資併購、人事、合作、訴訟、監管與政策、市場與基礎設施，也包含資安事件、漏洞修補與隱私影響" },
  { key: "paper", label: "論文", section: "論文研究", guide: "研究論文、技術報告、基準與資料集" },
  { key: "tip", label: "教學", section: "技巧與觀點", guide: "教學、實務經驗、使用技巧、提示詞與工具用法、深度技術解析" },
  { key: "opinion", label: "觀點", section: "技巧與觀點", guide: "人物觀點、評論、分析、訪談、現象與趨勢討論" },
] as const;

/**
 * 内容理解一步给每篇资料判的“内容类型”（写在 prompts/content-understanding.md 里，改了类型要同步改那份提示词）。
 * 评分提示词（prompts/selection-score.md）按类型给五个维度不同的权重。
 */
export const ITEM_TYPES = ["model_release", "product_launch", "tool_or_prompt", "research_paper", "industry_event", "opinion_analysis", "tutorial_explainer"] as const;

// ── 標籤詞表（台灣正體中文） ────────────────────────────────────────────────────────────

/** 每篇資料的第一個標籤必須是這些「分類標籤」之一。 */
export const CATEGORY_TAGS = [
  "產品更新", "模型發布", "論文/研究", "開源專案", "教學/實務", "現象/趨勢", "專家觀點", "評測/基準", "安全/對齊", "產業動態", "政策/法規",
  "非AI/通用工具", "其他",
] as const;

/** Stable primary-tag fallback for each public category key. */
export const CATEGORY_TAG_BY_KEY: Readonly<Record<(typeof CATEGORIES)[number]["key"], (typeof CATEGORY_TAGS)[number]>> = {
  "ai-models": "模型發布",
  "ai-products": "產品更新",
  industry: "產業動態",
  paper: "論文/研究",
  tip: "教學/實務",
  opinion: "專家觀點",
};

/** 可選的主題標籤（台灣正體科技術語）。 */
export const TOPIC_TAGS = [
  "Agent", "程式開發", "推理", "多模態", "語音", "視訊/影片", "圖像生成", "RAG", "邊緣端/裝置端", "資料/訓練", "搜尋", "部署/工程", "開源生態", "具身智能/機器人", "MCP/工具調用",
  "資訊安全", "系統架構", "程式語言", "開發工具", "硬體/半導體", "記憶體/HBM", "資料中心/電力", "獨立開發", "前沿科學", "數位權益",
] as const;

/** 可選的實體標籤（公司、機構、平台）。 */
export const ENTITY_TAGS = ["OpenAI", "Anthropic", "DeepSeek", "DeepMind", "Google", "Meta", "Microsoft", "xAI", "Hugging Face", "GitHub", "arXiv"] as const;

/** 模型常寫的近義詞與簡中/俗語，統一對映成台灣正體詞表。 */
export const TAG_SYNONYMS: Readonly<Record<string, string>> = {
  // 教學 / 實務
  "教程/玩法": "教學/實務", "技巧/最佳实践": "教學/實務", "教程/实践": "教學/實務", "教學/實踐": "教學/實務", "教程": "教學/實務", "教学": "教學/實務", "教學": "教學/實務", "玩法": "教學/實務", "指南": "教學/實務", "技巧": "教學/實務", "最佳实践": "教學/實務", "實作": "教學/實務", "实践": "教學/實務", "實踐": "教學/實務",
  // 產業動態
  "合作/生态": "產業動態", "融资/收购": "產業動態", "公司动态": "產業動態", "行业动态": "產業動態", "行業動態": "產業動態", "行业": "產業動態", "行業": "產業動態", "产业": "產業動態", "產業": "產業動態", "动态": "產業動態", "動態": "產業動態", "合作": "產業動態", "生态": "產業動態", "生態": "產業動態", "融资": "產業動態", "融資": "產業動態", "收购": "產業動態", "收購": "產業動態", "投资": "產業動態", "投資": "產業動態", "并购": "產業動態", "併購": "產業動態",
  // 政策 / 法規
  "政策/监管": "政策/法規", "政策/監管": "政策/法規", "政策": "政策/法規", "监管": "政策/法規", "監管": "政策/法規", "法规": "政策/法規", "法規": "政策/法規", "主權ai": "政策/法規", "sovereign ai": "政策/法規", "出口管制": "政策/法規",
  // 安全 / 對齊
  "安全/对齐": "安全/對齊", "对齐": "安全/對齊", "對齊": "安全/對齊",
  // 論文 / 研究
  "论文/研究": "論文/研究", "论文": "論文/研究", "論文": "論文/研究", "研究": "論文/研究", "paper": "論文/研究", "papers": "論文/研究",
  // 開源專案
  "开源/仓库": "開源專案", "開源/倉庫": "開源專案", "開源/專案": "開源專案", "open-source": "開源專案", "开源": "開源專案", "開源": "開源專案", "仓库": "開源專案", "倉庫": "開源專案", "repo": "開源專案",
  // 產品與模型
  "产品更新": "產品更新", "产品": "產品更新", "產品": "產品更新", "更新": "產品更新", "模型发布": "模型發布", "发布": "模型發布", "發布": "模型發布", "模型": "模型發布",
  // 現象與趨勢
  "现象/趋势": "現象/趨勢", "趋势": "現象/趨勢", "趨勢": "現象/趨勢", "现象": "現象/趨勢", "現象": "現象/趨勢", "ai slop": "現象/趨勢", "workslop": "現象/趨勢",
  // 專家觀點（去「大佬」中國俚語）
  "大佬观点": "專家觀點", "大佬觀點": "專家觀點", "大老觀點": "專家觀點", "大佬": "專家觀點", "大老": "專家觀點", "观点": "專家觀點", "觀點": "專家觀點", "领袖观点": "專家觀點", "領袖觀點": "專家觀點",
  // 程式開發（去「編碼」中國用語）
  "编码": "程式開發", "編碼": "程式開發", "coding": "程式開發", "vibe coding": "程式開發", "agentic coding": "程式開發", "antigravity": "程式開發", "代码": "程式開發", "程式碼": "程式開發", "写代码": "程式開發", "寫程式": "程式開發",
  // 推理與測試期運算
  "test-time compute": "推理", "測試期運算": "推理", "reasoning": "推理",
  // Agent 與上下文工程
  "agentic": "Agent", "agentic ai": "Agent", "agent memory": "Agent", "context engineering": "Agent", "harness engineering": "Agent", "parallel agents": "Agent", "multi-agent": "Agent", "多代理": "Agent", "openclaw": "Agent", "langchain": "Agent", "langgraph": "Agent",
  // MCP、A2A 與 Agent Skills
  "mcp": "MCP/工具調用", "webmcp": "MCP/工具調用", "a2a": "MCP/工具調用", "agent skills": "MCP/工具調用", "skills": "MCP/工具調用", "tool use": "MCP/工具調用", "function calling": "MCP/工具調用",
  // 邊緣端 / 裝置端（去「端側」中國用語）
  "端侧": "邊緣端/裝置端", "端側": "邊緣端/裝置端", "on-device": "邊緣端/裝置端", "edge ai": "邊緣端/裝置端", "边缘端": "邊緣端/裝置端", "邊緣端": "邊緣端/裝置端", "设备端": "邊緣端/裝置端", "裝置端": "邊緣端/裝置端",
  // 資料 / 訓練（去「數據」中國用語）
  "数据/训练": "資料/訓練", "數據/訓練": "資料/訓練", "数据": "資料/訓練", "數據": "資料/訓練", "资料": "資料/訓練", "資料": "資料/訓練", "训练": "資料/訓練", "訓練": "資料/訓練", "continual learning": "資料/訓練", "持續學習": "資料/訓練",
  // 搜尋
  "搜索": "搜尋", "search": "搜尋", "deep research": "搜尋", "深度研究": "搜尋",
  // 視訊 / 影片
  "视频": "視訊/影片", "視頻": "視訊/影片", "影片": "視訊/影片", "视频生成": "視訊/影片", "影片生成": "視訊/影片",
  // 實體 AI / 機器人 / 自駕 / 世界模型
  "具身智能": "具身智能/機器人", "具身智慧": "具身智能/機器人", "physical ai": "具身智能/機器人", "實體ai": "具身智能/機器人", "world model": "具身智能/機器人", "world models": "具身智能/機器人", "世界模型": "具身智能/機器人", "机器人": "具身智能/機器人", "機器人": "具身智能/機器人", "自駕": "具身智能/機器人", "自動駕駛": "具身智能/機器人", "robotaxi": "具身智能/機器人", "embodied": "具身智能/機器人",
  // 評測與基準
  "评测/基准": "評測/基準", "評測": "評測/基準", "基准": "評測/基準", "基準": "評測/基準", "benchmark": "評測/基準",
  // 資訊安全（硬核系統資安、CVE 與漏洞）
  "資安": "資訊安全", "网络安全": "資訊安全", "網絡安全": "資訊安全", "信息安全": "資訊安全", "系统安全": "資訊安全", "系統安全": "資訊安全", "cve": "資訊安全", "cves": "資訊安全", "漏洞": "資訊安全", "零日": "資訊安全", "0-day": "資訊安全", "0day": "資訊安全", "rce": "資訊安全", "提權": "資訊安全", "提权": "資訊安全", "滲透測試": "資訊安全", "渗透测试": "資訊安全", "逆向工程": "資訊安全", "逆向": "資訊安全", "密碼學": "資訊安全", "密码学": "資訊安全", "供應鏈安全": "資訊安全", "供应链安全": "資訊安全", "駭客": "資訊安全", "黑客": "資訊安全", "安全防護": "資訊安全", "安全防御": "資訊安全", "安全扫描": "資訊安全", "prompt injection": "資訊安全", "提示詞注入": "資訊安全", "security": "資訊安全", "infosec": "資訊安全", "cybersecurity": "資訊安全",
  // 系統架構（作業系統、分散式架構與基礎設施）
  "系統與基礎設施": "系統架構", "系统架构": "系統架構", "基礎設施": "系統架構", "基础设施": "系統架構", "分布式系统": "系統架構", "分散式系統": "系統架構", "操作系统": "系統架構", "作業系統": "系統架構", "内核": "系統架構", "核心": "系統架構", "kernel": "系統架構", "linux": "系統架構", "ebpf": "系統架構", "数据库": "系統架構", "資料庫": "系統架構", "database": "系統架構", "网络协议": "系統架構", "網路協定": "系統架構", "容器": "系統架構", "docker": "系統架構", "k8s": "系統架構", "kubernetes": "系統架構", "systems": "系統架構", "infrastructure": "系統架構",
  // 程式語言與編譯器
  "编程语言": "程式語言", "編程語言": "程式語言", "语言": "程式語言", "語言": "程式語言", "编译器": "程式語言", "編譯器": "程式語言", "compiler": "程式語言", "runtime": "程式語言", "执行环境": "程式語言", "執行環境": "程式語言", "rust": "程式語言", "golang": "程式語言", "zig": "程式語言", "c++": "程式語言", "typescript": "程式語言", "languages": "程式語言",
  // 開發工具與終端
  "开发工具": "開發工具", "开发者工具": "開發工具", "命令行": "開發工具", "終端": "開發工具", "终端": "開發工具", "cli": "開發工具", "tui": "開發工具", "neovim": "開發工具", "vim": "開發工具", "包管理器": "開發工具", "套件管理": "開發工具", "dev-tools": "開發工具", "devtools": "開發工具",
  // 硬體與半導體
  "硬件": "硬體/半導體", "硬體": "硬體/半導體", "半导体": "硬體/半導體", "半導體": "硬體/半導體", "芯片": "硬體/半導體", "晶片": "硬體/半導體", "gpu": "硬體/半導體", "cpu": "硬體/半導體", "tpu": "硬體/半導體", "asic": "硬體/半導體", "cowos": "硬體/半導體", "risc-v": "硬體/半導體", "arm": "硬體/半導體", "嵌入式": "硬體/半導體", "单片机": "硬體/半導體", "單晶片": "硬體/半導體", "hardware": "硬體/半導體", "silicon": "硬體/半導體",
  // 記憶體與 HBM
  "記憶體": "記憶體/HBM", "内存": "記憶體/HBM", "內存": "記憶體/HBM", "顯存": "記憶體/HBM", "显存": "記憶體/HBM", "高頻寬記憶體": "記憶體/HBM", "高带宽内存": "記憶體/HBM", "hbm": "記憶體/HBM", "hbm3e": "記憶體/HBM", "hbm4": "記憶體/HBM", "dram": "記憶體/HBM", "ddr5": "記憶體/HBM", "ddr6": "記憶體/HBM", "gddr": "記憶體/HBM", "gddr7": "記憶體/HBM", "lpddr": "記憶體/HBM", "cxl": "記憶體/HBM", "memory": "記憶體/HBM", "美光": "記憶體/HBM", "micron": "記憶體/HBM", "海力士": "記憶體/HBM", "sk hynix": "記憶體/HBM",
  // 資料中心、算力電力與光互連
  "資料中心": "資料中心/電力", "数据中心": "資料中心/電力", "datacenter": "資料中心/電力", "data center": "資料中心/電力", "算力中心": "資料中心/電力", "neocloud": "資料中心/電力", "核電": "資料中心/電力", "核能": "資料中心/電力", "電網": "資料中心/電力", "电网": "資料中心/電力", "液冷": "資料中心/電力", "散熱": "資料中心/電力", "矽光子": "資料中心/電力", "硅光子": "資料中心/電力", "cpo": "資料中心/電力", "共封裝光學": "資料中心/電力",
  // 獨立開發（Indie Hackers / Show HN）
  "独立开发": "獨立開發", "獨立開發者": "獨立開發", "独立开发者": "獨立開發", "indie hacker": "獨立開發", "indie hackers": "獨立開發", "indiehacker": "獨立開發", "show hn": "獨立開發", "side project": "獨立開發", "副业": "獨立開發", "自托管": "獨立開發", "自託管": "獨立開發", "self-hosted": "獨立開發", "indie": "獨立開發",
  // 前沿科學與硬科技
  "科学": "前沿科學", "科學": "前沿科學", "生物": "前沿科學", "医学": "前沿科學", "醫學": "前沿科學", "量子计算": "前沿科學", "量子計算": "前沿科學", "量子": "前沿科學", "航天": "前沿科學", "航太": "前沿科學", "数学": "前沿科學", "數學": "前沿科學", "science": "前沿科學",
  // 數位權益與開放網路
  "数字权益": "數位權益", "數位權利": "數位權益", "数字权利": "數位權益", "隐私": "數位權益", "隱私": "數位權益", "privacy": "數位權益", "反垄断": "數位權益", "反壟斷": "數位權益", "开放网络": "數位權益", "開放網路": "數位權益", "开源许可": "數位權益", "開源授權": "數位權益", "自由软件": "數位權益", "自由軟體": "數位權益", "版权": "數位權益", "版權": "數位權益",
  // 通用工具與媒體
  "vllm": "部署/工程", "sglang": "部署/工程", "ollama": "邊緣端/裝置端",
  "非ai": "非AI/通用工具", "non-ai": "非AI/通用工具", "通用工具": "非AI/通用工具", "工程工具": "非AI/通用工具",
  "devops": "非AI/通用工具",
  "媒体": "媒體", "个人": "個人", "周刊": "週刊",
};

/** 模型漏了分類標籤時，按內容類型補一個。 */
export const CATEGORY_BY_ITEM_TYPE: Readonly<Record<string, string>> = {
  model_release: "模型發布",
  product_launch: "產品更新",
  tool_or_prompt: "教學/實務",
  research_paper: "論文/研究",
  industry_event: "產業動態",
  opinion_analysis: "專家觀點",
  tutorial_explainer: "教學/實務",
};

// ── 公司与主体 ──────────────────────────────────────────────────────────────────────────

export interface EntityDefinition {
  name: string;
  displayTag: string | null;
  aliases: string[];
  ticker?: {
    symbol: string;
    exchange: string;
    shortName?: string;
  };
}

/** 公司主题：id → 显示名、卡片上显示的标签（null 表示只用 entity:<id> 归类）、别名、股票代码。 */
export const ENTITIES: Record<string, EntityDefinition> = {
  openai: { name: "OpenAI", displayTag: "OpenAI", aliases: ["OpenAI", "ChatGPT", "Sora", "Codex", "GPT"] },
  anthropic: { name: "Anthropic", displayTag: "Anthropic", aliases: ["Anthropic", "Claude"] },
  google: {
    name: "Google",
    displayTag: "Google",
    aliases: ["Google", "DeepMind", "Gemini", "Antigravity", "谷歌", "Alphabet"],
    ticker: { symbol: "GOOGL", exchange: "NASDAQ", shortName: "Alphabet" },
  },
  deepseek: { name: "DeepSeek", displayTag: "DeepSeek", aliases: ["DeepSeek", "深度求索"] },
  qwen: {
    name: "千問 Qwen",
    displayTag: null,
    aliases: ["Qwen", "通義", "通义", "千問", "千问", "阿里", "阿里巴巴"],
    ticker: { symbol: "9988.HK", exchange: "HKEX", shortName: "阿里巴巴" },
  },
  kimi: { name: "Kimi / 月之暗面", displayTag: null, aliases: ["Kimi", "月之暗面", "Moonshot"] },
  minimax: { name: "MiniMax", displayTag: null, aliases: ["MiniMax", "海螺"] },
  zhipu: { name: "智譜 GLM", displayTag: null, aliases: ["智譜", "智谱", "GLM", "Z.ai"] },
  xai: { name: "xAI", displayTag: "xAI", aliases: ["xAI", "Grok"] },
  meta: {
    name: "Meta",
    displayTag: "Meta",
    aliases: ["Meta", "Muse", "Muse Spark", "Muse Wonder", "Muse Glimmer", "Llama"],
    ticker: { symbol: "META", exchange: "NASDAQ", shortName: "Meta" },
  },
  microsoft: {
    name: "Microsoft",
    displayTag: "Microsoft",
    aliases: ["Microsoft", "微軟", "微软", "Copilot"],
    ticker: { symbol: "MSFT", exchange: "NASDAQ", shortName: "Microsoft" },
  },
  nvidia: {
    name: "NVIDIA",
    displayTag: null,
    aliases: ["NVIDIA", "英偉達", "英伟达", "輝達"],
    ticker: { symbol: "NVDA", exchange: "NASDAQ", shortName: "NVIDIA" },
  },
  amd: {
    name: "AMD",
    displayTag: "AMD",
    aliases: ["AMD", "Ryzen", "EPYC", "Instinct", "Radeon", "ROCm", "超微"],
    ticker: { symbol: "AMD", exchange: "NASDAQ", shortName: "AMD" },
  },
  intel: {
    name: "Intel",
    displayTag: "Intel",
    aliases: ["Intel", "英特爾", "英特尔", "Xeon", "Gaudi", "Crescent Island", "Intel Foundry", "18A"],
    ticker: { symbol: "INTC", exchange: "NASDAQ", shortName: "Intel" },
  },
  apple: {
    name: "Apple",
    displayTag: "Apple",
    aliases: ["Apple", "苹果", "蘋果", "Apple Intelligence"],
    ticker: { symbol: "AAPL", exchange: "NASDAQ", shortName: "Apple" },
  },
  amazon: {
    name: "Amazon",
    displayTag: "Amazon",
    aliases: ["Amazon", "亚马逊", "亞馬遜", "AWS"],
    ticker: { symbol: "AMZN", exchange: "NASDAQ", shortName: "Amazon" },
  },
  tsmc: {
    name: "台積電",
    displayTag: "TSMC",
    aliases: ["台積電", "TSMC", "2330", "Taiwan Semiconductor"],
    ticker: { symbol: "2330.TW", exchange: "TWSE", shortName: "台積電" },
  },
  cloudflare: {
    name: "Cloudflare",
    displayTag: "Cloudflare",
    aliases: ["Cloudflare", "Cloudflare Workers", "Cloudflare AI"],
    ticker: { symbol: "NET", exchange: "NYSE", shortName: "Cloudflare" },
  },
  vercel: {
    name: "Vercel",
    displayTag: "Vercel",
    aliases: ["Vercel", "Next.js", "v0"],
  },
  spacex: {
    name: "SpaceX",
    displayTag: "SpaceX",
    aliases: ["SpaceX", "SpaceXSI", "Starship", "星艦", "Starlink", "星鏈"],
  },
  mistral: { name: "Mistral", displayTag: "Mistral", aliases: ["Mistral", "Mixtral", "Magistral", "Devstral", "Codestral"] },
  perplexity: { name: "Perplexity", displayTag: "Perplexity", aliases: ["Perplexity", "Sonar"] },
  elevenlabs: { name: "ElevenLabs", displayTag: "ElevenLabs", aliases: ["ElevenLabs", "Eleven Labs"] },
  meituan: {
    name: "美團",
    displayTag: "美團",
    aliases: ["美團", "美团", "美團到店"],
    ticker: { symbol: "3690.HK", exchange: "HKEX", shortName: "美團" },
  },
  pdd: {
    name: "拼多多",
    displayTag: "PDD",
    aliases: ["拼多多", "PDD", "Temu"],
    ticker: { symbol: "PDD", exchange: "NASDAQ", shortName: "拼多多" },
  },
  "hugging-face": { name: "Hugging Face", displayTag: "Hugging Face", aliases: ["Hugging Face"] },
  github: { name: "GitHub", displayTag: "GitHub", aliases: ["GitHub", "GitHub Copilot", "GitHub Actions", "GitHub Models", "GitHub Spark"] },
  pytorch: { name: "PyTorch", displayTag: null, aliases: ["PyTorch", "torch.compile", "TorchDynamo"] },
  n8n: { name: "n8n", displayTag: null, aliases: ["n8n"] },
  langchain: { name: "LangChain", displayTag: null, aliases: ["LangChain", "LangGraph", "LangSmith"] },
  openclaw: { name: "OpenClaw", displayTag: null, aliases: ["OpenClaw", "ClawOps"] },
  cursor: { name: "Cursor", displayTag: null, aliases: ["Cursor", "Anysphere"] },
  openrouter: { name: "OpenRouter", displayTag: null, aliases: ["OpenRouter"] },
};

/**
 * 身份词典：摘要和标题里出现的公司，必须在原文里也出现过，否则退回原标题、丢掉摘要（防止模型张冠李戴）。
 * 行业没有这个问题时可以留空数组。
 */
export const IDENTITY_LEXICON: ReadonlyArray<{ id: string; name: string; patterns: RegExp[] }> = [
  { id: "openai", name: "OpenAI", patterns: [/openai|chatgpt|\bgpt-?(?:[o\d]|ada)\b|\bsora\b|\bcodex\b|\beim-?\d+\b/i] },
  { id: "anthropic", name: "Anthropic", patterns: [/anthropic|\bclaude\b/i, /\b(?:opus|sonnet|haiku)\s*\d+(?:[.\-]\d+)*\b/i, /\bfable\s*\d+(?:[.\-]\d+)*\b|\bmythos\b/i] },
  { id: "google", name: "Google / Gemini", patterns: [/google|deepmind|\bgemini\b|\bgemma\b|\bantigravity\b|notebooklm|\bveo\s?\d|\bAlphaFold\b|\bAMIE\b/i] },
  { id: "deepseek", name: "DeepSeek", patterns: [/deepseek|深度求索/i] },
  { id: "xai", name: "xAI / Grok", patterns: [/\bxai\b|\bgrok\b/i] },
  { id: "meta", name: "Meta / Muse", patterns: [/\bMeta\b/, /\bmeta\s?ai\b|\bmuse\s?(?:spark|wonder|glimmer|ember|code|image|video|realtime|charm|ai)\b|\bmuse\.ai\b|\bllama\b/i] },
  { id: "microsoft", name: "Microsoft / Copilot", patterns: [/microsoft|copilot|微軟|微软/i] },
  { id: "nvidia", name: "NVIDIA", patterns: [/nvidia|輝達|英偉達|英伟达|\bnemotron\b|\bnemo\b|\bblackwell\b|\brubin(?:\s+ultra)?\b|\bcuda\b|\bopenshell\b/i] },
  { id: "amd", name: "AMD", patterns: [/\bamd\b|\bryzen\b|\bepyc\b|\binstinct\b|\brocm\b|超微/i] },
  { id: "intel", name: "Intel", patterns: [/\bintel\b|英特爾|英特尔|\bxeon\b|\bgaudi\b|\bcrescent\s+island\b/i] },
  { id: "cloudflare", name: "Cloudflare", patterns: [/cloudflare/i] },
  { id: "vercel", name: "Vercel", patterns: [/\bvercel\b/i] },
  { id: "spacex", name: "SpaceX", patterns: [/spacex|starlink|星鏈|星链|星艦|星舰|\bstarship\b/i] },
  { id: "qwen", name: "千問 Qwen", patterns: [/\bqwen|通義|通义|千問|千问/i] },
  { id: "hugging-face", name: "Hugging Face", patterns: [/hugging\s?face/i] },
  { id: "github", name: "GitHub", patterns: [/github/i] },
  { id: "pytorch", name: "PyTorch", patterns: [/\bpytorch\b/i] },
  { id: "n8n", name: "n8n", patterns: [/\bn8n\b/i] },
  { id: "langchain", name: "LangChain", patterns: [/\b(?:langchain|langgraph|langsmith)\b/i] },
  { id: "openclaw", name: "OpenClaw", patterns: [/\b(?:openclaw|clawops)\b/i] },
  { id: "cursor", name: "Cursor", patterns: [/\bCursor\b/] },
  { id: "kimi", name: "Kimi / 月之暗面", patterns: [/\bkimi\b|月之暗面|\bmoonshot\s?ai\b/i] },
  { id: "openrouter", name: "OpenRouter", patterns: [/openrouter/i] },
  { id: "minimax", name: "MiniMax", patterns: [/minimax/i] },
  { id: "zhipu", name: "智譜 GLM", patterns: [/智譜|智谱|\bglm-?[4-9]|\bz\.ai\b/i] },
  { id: "hunyuan", name: "騰訊混元", patterns: [/混元|hunyuan|騰訊|腾讯/i] },
  { id: "doubao", name: "字節豆包", patterns: [/豆包|doubao|字節跳動|字节跳动|bytedance|seedance|seedream|seededit|即夢|即梦/i] },
  { id: "mistral", name: "Mistral", patterns: [/mistral|mixtral|magistral|devstral|codestral/i] },
  { id: "perplexity", name: "Perplexity", patterns: [/\bPerplexity\b/] },
  { id: "runway", name: "Runway", patterns: [/\brunway\b/i] },
  { id: "suno", name: "Suno", patterns: [/\bsuno\b/i] },
  { id: "midjourney", name: "Midjourney", patterns: [/midjourney/i] },
  { id: "stability-ai", name: "Stability AI", patterns: [/stability\s?ai/i] },
  { id: "elevenlabs", name: "ElevenLabs", patterns: [/eleven\s?labs/i] },
  { id: "vllm", name: "vLLM", patterns: [/\bvllm\b/i] },
  { id: "ollama", name: "Ollama", patterns: [/\bollama\b/i] },
  { id: "windsurf", name: "Windsurf", patterns: [/windsurf/i] },
  { id: "devin", name: "Devin", patterns: [/\bdevin\b/i] },
  { id: "manus", name: "Manus", patterns: [/\bmanus\b/i] },
  { id: "apple", name: "Apple AI", patterns: [/\bapple\s?(intelligence|silicon|ai)\b|蘋果(?:智慧|智能|\s?AI)|苹果(?:智能|\s?AI)/i] },
  { id: "amazon", name: "Amazon / AWS", patterns: [/amazon|\baws\b|\btrainium\b|\binferentia\b|\bbedrock\b|亞馬遜|亚马逊/i] },
  { id: "baidu", name: "百度文心", patterns: [/百度|baidu|文心|\bernie\s?bot\b/i] },
];

/** 这些域名上的文章，发布方就是对应的公司（托管平台如 GitHub、arXiv 不算）。 */
export const PUBLISHER_DOMAINS: ReadonlyArray<{ entityId: string; domains: readonly string[] }> = [
  { entityId: "openai", domains: ["openai.com"] },
  { entityId: "anthropic", domains: ["anthropic.com", "claude.com"] },
  { entityId: "google", domains: ["deepmind.google", "ai.google", "blog.google"] },
  { entityId: "deepseek", domains: ["deepseek.com"] },
  { entityId: "xai", domains: ["x.ai"] },
  { entityId: "meta", domains: ["ai.meta.com", "research.meta.ai", "dev.meta.ai"] },
  { entityId: "microsoft", domains: ["microsoft.com"] },
  { entityId: "nvidia", domains: ["nvidia.com"] },
  { entityId: "amd", domains: ["amd.com"] },
  { entityId: "intel", domains: ["intel.com"] },
  { entityId: "cloudflare", domains: ["blog.cloudflare.com", "cloudflare.com"] },
  { entityId: "vercel", domains: ["vercel.com"] },
  { entityId: "spacex", domains: ["spacex.com", "starlink.com"] },
  { entityId: "mistral", domains: ["mistral.ai"] },
  { entityId: "perplexity", domains: ["perplexity.ai"] },
  { entityId: "elevenlabs", domains: ["elevenlabs.io"] },
  { entityId: "qwen", domains: ["qwen.ai"] },
  { entityId: "github", domains: ["github.blog"] },
  { entityId: "pytorch", domains: ["pytorch.org"] },
  { entityId: "n8n", domains: ["n8n.io"] },
  { entityId: "langchain", domains: ["langchain.com"] },
  { entityId: "cursor", domains: ["cursor.com"] },
  { entityId: "openrouter", domains: ["openrouter.ai"] },
];

/** 原文里的这些写法也算提到了对应公司。 */
export const IDENTITY_CONTEXT_ALIASES: ReadonlyArray<{ entityId: string; pattern: RegExp }> = [
  { entityId: "meta", pattern: /@AIatMeta\b/i },
  { entityId: "zhipu", pattern: /\bZhipu(?:\s+AI\b|['’]s\b)/i },
];
