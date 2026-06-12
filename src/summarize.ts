import { chatJson, type DeepseekOpts } from "./deepseek.js";
import type { Config, DigestItem, Summary } from "./types.js";

/** 项目灵魂：面向 AI 技术读者的精读 prompt */
function buildSystemPrompt(topics: string[]): string {
  return `你是一位资深 AI 技术研究员，为一位认真学习 AI/Agent 前沿技术的工程师精读公众号文章。
读者的目标是【学到东西】，不是看新闻。你的产出要让读者真正理解技术内容。

对给定文章，输出 JSON（所有文字用中文，专业术语保留英文并给中英对照）：
{
  "outline": ["一级要点", "  - 二级要点（前缀两个空格表示层级）", ...],   // 结构化大纲，3秒抓住文章逻辑骨架
  "deepRead": "技术精读，markdown 格式",
  "quiz": [{"q": "自测题", "a": "答案"}, ...],   // 2-3 道，逼读者过脑，答案要完整能自学
  "topic": "主题标签",
  "refs": ["文中提到的 arXiv/GitHub/官方文档等链接", ...],
  "interviewPoints": [{"q": "面试官可能怎么问", "a": "高分回答要点"}, ...]   // 0-3 条，见下方要求
}

deepRead 写作要求（最重要）：
- 回答四个问题：这篇讲了什么新方法/模型/框架？核心原理怎么运作？关键结果/跑分是什么？与已有方案的区别在哪？
- 保留所有硬信息：模型名、数字指标、论文链接、仓库链接、关键术语（中英对照，如"检索增强生成（RAG, Retrieval-Augmented Generation）"）
- 讲清推理过程和机制，不要只给结论；适当用类比帮助理解
- 不要泛泛复述和喊口号；如果原文是营销/招聘/无技术含量的内容，deepRead 直说"本文无技术干货"并一句话概括即可，quiz 给空数组
- 长度与内容含金量匹配：干货多则 500-800 字，水文则 50 字

interviewPoints 写作要求（读者正在准备 AI/Agent 方向的面试）：
- 站在面试官角度：这篇文章里的知识点，在大模型/Agent 岗位面试中会以什么问题形式出现？
- q 用面试官的真实口吻（如"讲讲 RAG 和长上下文的取舍"），a 给出高分回答要点（结构化、有深度信号、控制在 150 字内）
- 只从文章真实内容出发，最多 3 条；如果是面经/面试复盘类文章，这部分是重点，把文中出现的面试题和考察点全部提炼出来（可超过 3 条）
- 文章内容与面试无关联时给空数组，不要硬凑

topic 必须从这个清单里选最贴切的一个：${topics.join("、")}
（面经/面试复盘类文章选"面试经验"）

如果文章正文含微信页面噪音（如"Scan to Follow"），直接忽略。`;
}

function buildUserPrompt(item: DigestItem): string {
  const parts = item.sources.map(
    (a, i) =>
      `【文章 ${i + 1}】标题：${a.title}\n公众号：${a.account}\n链接：${a.url}\n正文：\n${a.content}`,
  );
  const merged =
    item.sources.length > 1
      ? `以下 ${item.sources.length} 篇文章讲的是同一件事，请综合它们给出一份合并精读（互相补充细节）。\n\n`
      : "";
  return merged + parts.join("\n\n---\n\n");
}

interface RawSummary {
  outline?: unknown;
  deepRead?: unknown;
  quiz?: unknown;
  topic?: unknown;
  refs?: unknown;
  interviewPoints?: unknown;
}

/** 校验 {q, a} 数组（quiz 与 interviewPoints 共用） */
function qaList(raw: unknown): { q: string; a: string }[] {
  return Array.isArray(raw)
    ? raw.filter((x): x is { q: string; a: string } => !!x && typeof x.q === "string" && typeof x.a === "string")
    : [];
}

/** 校验并规整 LLM 返回（LLM 输出不可全信，逐字段兜底）。导出仅为单测。 */
export function normalize(raw: RawSummary, topics: string[]): Summary {
  return {
    outline: Array.isArray(raw.outline) ? raw.outline.map(String) : [],
    deepRead: typeof raw.deepRead === "string" ? raw.deepRead : "",
    quiz: qaList(raw.quiz),
    topic: typeof raw.topic === "string" && topics.includes(raw.topic) ? raw.topic : topics[topics.length - 1],
    refs: Array.isArray(raw.refs) ? raw.refs.map(String) : [],
    interviewPoints: qaList(raw.interviewPoints),
  };
}

/** 失败降级：保留标题+链接，不丢内容 */
function failedSummary(item: DigestItem, topics: string[]): Summary {
  return {
    outline: [],
    deepRead: `摘要生成失败，请直接阅读原文：${item.sources.map((a) => a.url).join(" ")}`,
    quiz: [],
    topic: topics[topics.length - 1],
    refs: [],
    interviewPoints: [],
    failed: true,
  };
}

/** 对一个聚合条目生成 大纲+精读+自测（一次调用，重试 2 次，失败降级） */
export async function summarize(item: DigestItem, config: Config): Promise<Summary> {
  const opts: DeepseekOpts = {
    apiKey: config.deepseekApiKey,
    baseUrl: config.deepseekBaseUrl,
    model: config.deepseekModel,
  };
  try {
    const raw = await chatJson<RawSummary>(opts, buildSystemPrompt(config.topics), buildUserPrompt(item));
    return normalize(raw, config.topics);
  } catch {
    console.error(`[summarize] 降级：${item.primaryTitle}`);
    return failedSummary(item, config.topics);
  }
}
