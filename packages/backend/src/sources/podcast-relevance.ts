// Domain relevance filter for external general-business podcast feeds (e.g., BigGo finance podcasts).
// Keeps AI, software, semiconductor, cloud, frontier tech, and tech-company episodes while filtering out
// unrelated lifestyle, hospitality, restaurant, or traditional non-tech interviews.
import { ENTITIES } from "@888news/industry/taxonomy";

const TECH_AI_ASCII_RE = new RegExp(
  "\\b(" +
    [
      "ai", "agi", "llm", "llms", "gpt", "chatgpt", "claude", "gemini", "grok", "deepseek", "qwen", "llama", "mistral",
      "openai", "anthropic", "deepmind", "nvidia", "tsmc", "amd", "intel", "arm", "qualcomm", "broadcom", "asml",
      "apple", "google", "alphabet", "microsoft", "meta", "amazon", "aws", "azure", "tesla", "spacex", "xai",
      "perplexity", "cursor", "copilot", "github", "gitlab", "cloudflare", "vercel", "supabase", "databricks", "snowflake",
      "palantir", "figma", "notion", "stripe", "shopify", "bytedance", "tiktok", "alibaba", "tencent", "huawei",
      "gpu", "gpus", "tpu", "npu", "asic", "cuda", "chip", "chips", "semiconductor", "semiconductors", "foundry", "wafer", "hbm",
      "machine learning", "deep learning", "neural network", "transformer", "diffusion", "multimodal", "reasoning",
      "agent", "agents", "agentic", "mcp", "rag", "fine-tuning", "inference", "pretraining", "benchmark", "benchmarks",
      "open source", "open-source", "open weights", "saas", "paas", "iaas", "cloud", "kubernetes", "docker", "devops",
      "cybersecurity", "infosec", "ransomware", "zero-day", "vulnerability", "encryption", "quantum",
      "robotics", "humanoid", "autonomous", "self-driving", "robotaxi", "waymo", "drone", "starlink", "biotech",
      "software", "developer", "developers", "coding", "programming", "compiler", "database", "api", "sdk",
      "silicon valley", "venture capital", "tech", "startup", "startups", "fintech", "crypto", "blockchain", "bitcoin",
      "data center", "datacenter", "hyperscaler", "compute", "token", "tokens",
    ].join("|") +
    ")\\b",
  "i"
);

const TECH_AI_CJK_RE =
  /(人工智慧|人工智能|大模型|語言模型|生成式|深度學習|機器學習|神經網路|神经网络|算力|晶片|芯片|半導體|半导体|晶圓|晶圆|台積電|台积电|輝達|英偉達|英伟达|微軟|微软|谷歌|蘋果|苹果|亞馬遜|亚马逊|字節|字节|騰訊|腾讯|華為|华为|開源|开源|雲端|云端|雲計算|云计算|資料中心|数据中心|資料科學|演算法|算法|軟體|软件|硬體|硬件|開發者|开发者|程式|编程|代碼|代码|網路安全|网络安全|資安|资安|機器人|机器人|具身|自駕|自動駕駛|自动驾驶|星艦|星舰|量子計算|量子计算|科技|矽谷|硅谷|新創|创投|創投|獨角獸|独角兽|代理人|智能體|智能体|推理模型|多模態|多模态)/;

const ENTITY_NAMES_LOWER = Object.values(ENTITIES)
  .flatMap((e) => [e.name, ...e.aliases])
  .map((s) => s.trim().toLowerCase())
  .filter((s) => s.length >= 3);

export interface PodcastRelevanceInput {
  title?: string | null;
  titleZh?: string | null;
  summaryZh?: string | null;
  keyPoints?: string[] | null;
  podcastTitle?: string | null;
  searchText?: string | null;
}

/**
 * Returns true if a podcast episode has clear AI, software, semiconductor, or frontier-tech relevance.
 * Used both at ingestion time (BigGo general finance feed) and at publication read time.
 */
export function isTechAiRelevantPodcast(ep: PodcastRelevanceInput): boolean {
  const combined = [
    ep.title,
    ep.titleZh,
    ep.summaryZh,
    ...(ep.keyPoints ?? []),
    ep.podcastTitle,
    ep.searchText,
  ]
    .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
    .join(" ");

  if (!combined) return false;
  if (TECH_AI_ASCII_RE.test(combined) || TECH_AI_CJK_RE.test(combined)) {
    return true;
  }

  const lower = combined.toLowerCase();
  for (const name of ENTITY_NAMES_LOWER) {
    if (/[\u4e00-\u9fa5]/.test(name)) {
      if (lower.includes(name)) return true;
    } else if (/^[a-z0-9._-]+$/.test(name)) {
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (new RegExp(`\\b${escaped}\\b`, "i").test(combined)) return true;
    }
  }

  return false;
}
