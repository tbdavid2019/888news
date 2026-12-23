import test from "node:test";
import assert from "node:assert/strict";
import { isTechAiRelevantPodcast } from "../packages/backend/src/sources/podcast-relevance.ts";

test("isTechAiRelevantPodcast rejects unrelated hospitality/restaurant interviews", () => {
  assert.equal(
    isTechAiRelevantPodcast({
      title: "Building a Michelin-Star Restaurant Empire in Singapore",
      titleZh: "專訪新加坡米其林餐廳創辦人：餐飲品牌經營與菜單設計心法",
      summaryZh: "本集邀請新加坡知名餐飲集團創辦人分享如何打造高端料理體驗、控制食材成本與培訓廚房團隊。",
      keyPoints: ["新加坡餐飲", "餐廳經營", "米其林"],
      podcastTitle: "Hospitality Founders Talk",
    }),
    false
  );
});

test("isTechAiRelevantPodcast accepts AI, software, and semiconductor episodes", () => {
  assert.equal(
    isTechAiRelevantPodcast({
      title: "Inside NVIDIA's Blackwell Architecture and AI Inference Economics",
      summaryZh: "深入解析輝達新一代 GPU 架構與大模型推論成本趨勢。",
      podcastTitle: "Acquired",
    }),
    true
  );

  assert.equal(
    isTechAiRelevantPodcast({
      title: "台積電先進製程與 AI 晶片供應鏈解析",
      summaryZh: "探討 2 奈米晶圓代工產能與資料中心算力需求。",
      podcastTitle: "科技島讀",
    }),
    true
  );
});
