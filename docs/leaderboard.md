# 模型榜与 Codex 重置监控

这两个模块只对 AI 行业有意义。别的行业在 `industry/features.ts` 里关掉即可（见 [把它改成你的行业](customize.md#6-只对-ai-有意义的两个模块industryfeaturests)）。

## 模型榜（`/leaderboard`）

把多家公开评测（Artificial Analysis、LMArena、LiveBench、Epoch、EQ-Bench、Vals 等）的成绩放在一起，算出一个尽量不和已知成绩冲突的完整排名，另有编程、推理、知识等分类榜。方法对读者公开：

- `/leaderboard/rules`：排名怎么算（共识方法 v17，加权不完整 Kemeny 排序）。
- `/leaderboard/sources`：每个评测来源测什么、状态如何、是否参与排名。
- `/leaderboard/decisions`：OpenRouter 决策模型分类份额与变化观察榜。

**更新**：每 3 小时（00:05、03:05、06:05、09:05、12:05、15:05、18:05、21:05，`Asia/Shanghai`）检查一遍所有上游。某个来源抓取失败时沿用它上一份快照；只有证据真的变了，才发布新的一轮。新装好的站在 worker 第一次启动时会立刻算一轮。

**需要的 key**：

- `ARTIFICIAL_ANALYSIS_API_KEY`：Artificial Analysis 这一项要它自己的 key。没有时这一项不参与，它的份额空着，不转给别的评测，所以榜单会和 AIHOT 的不一样。
- `GITHUB_TOKEN`（可选）：只读 token，提高读 GitHub 的配额。

**模型名录**：模型的显示名、厂商、发布日期，以及每家评测对同一个模型的不同叫法，放在 `database/seeds/` 的模型名录里，首次启动时导入（`scripts/seed.ts`）。这样新站抓到的成绩会归到和 AIHOT 一样的模型上。名录里没有的新模型，会按评测给出的名字自动建立，名字和厂商可能不够规整。

**价格与模型信息自动同步**：本地手工核验价格放在 `database/seeds/lb-official-prices-YYYY-MM-DD.json`（最高优先级）；本地未收录的新模型会在每次排程刷新（以及 worker 启动补齐）时，自动从 `models.dev` 各厂商第一方目录与 OpenRouter 公开目录同步 API 价格、上下文窗口、规范显示名与厂商归属（仅开放权重而无官方 API 的模型自动记为“无官方价”）。手工更新本地种子或立即触发同步可运行：

```bash
node --env-file=.env scripts/import-leaderboard-prices.ts
```

**代码**：

| 位置 | 内容 |
|---|---|
| `packages/backend/src/leaderboard/source-registry.json` | 评测来源登记：分组、状态、份额、说明 |
| `packages/backend/src/leaderboard/fetch/sources/` | 每个上游一个读取器 |
| `packages/backend/src/leaderboard/method/` | v17 的计算（`consensus.ts`、`kemeny.ts`） |
| `apps/web/app/features/leaderboard/`、`apps/web/app/routes/leaderboard*.tsx` | 页面 |

**工具**：

```bash
node --env-file=.env scripts/lb-round.ts --fetch      # 立刻抓一遍并算一轮
node --env-file=.env scripts/lb-fetch-check.ts        # 只抓不写，和已存的快照逐行对比，检查读取器
```

**改方法**：`consensus.ts` 里的每个常数都是方法的一部分，改了会改变读者看到的排名。改方法时，把 `/leaderboard/rules` 页面上的文字一起改掉，并升方法版本：页面上写的必须和实际算法一致。

## 多平台重置监控（`/resets`、`/codex-reset`）

同时追踪 Codex（`@thsottiaux`）、Antigravity、Claude（`@ClaudeDevs`）、Grok 的用量重置消息：预告、进展、确认完成、撤回，给出预计生效时间和原帖链接。机器可读接口为 `/api/v1/codex-resets`。

- 支持 `SOCIALDATA_API_KEY` 读取 X；未配置时自动降级使用 `2md` Universal Reader 与已采集文章同步。
- 平时每 5 分钟看一次，有预告或故障时 3 分钟一次；每天 04:40 再回看过去 48 小时补漏。
- 帖子由模型识别（`MONITOR_MODEL`，默认用默认模型），但状态怎么变由代码决定：模型的措辞本身不能确认任何事。
- 拿不准的识别会停在后台“Codex 重置”页等人看，可以改归属、补充、撤回。
- 配置了飞书内容推送时，重置预告和确认会推送到群里。
