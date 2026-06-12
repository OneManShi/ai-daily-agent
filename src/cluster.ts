import { chatJson } from "./deepseek.js";
import type { Article, Config, DigestItem } from "./types.js";

const SYSTEM = `你帮用户识别"讲同一件事"的公众号文章（AI 圈大新闻常被多个号同时报道）。
给你一组文章的标题和摘要片段，把讲同一事件/同一论文/同一发布的文章分到一组。
只有确实是同一件事才合并；主题相近但事件不同的不要合并。
输出 JSON：{"groups": [[0, 2], [1], [3]]}，数字是文章序号，每篇必须恰好出现一次。`;

/** 每篇各成一条（无需聚类或聚类失败时的降级） */
function singletons(articles: Article[]): DigestItem[] {
  return articles.map((a) => ({ sources: [a], primaryTitle: a.title }));
}

/** 校验 LLM 返回的分组：每个序号恰好出现一次，否则视为无效 */
export function validGroups(groups: unknown, n: number): groups is number[][] {
  if (!Array.isArray(groups)) return false;
  const seen = new Set<number>();
  for (const g of groups) {
    if (!Array.isArray(g)) return false;
    for (const i of g) {
      if (typeof i !== "number" || !Number.isInteger(i) || i < 0 || i >= n || seen.has(i)) return false;
      seen.add(i);
    }
  }
  return seen.size === n;
}

/** 把讲同一主题的多篇合并。失败降级为每篇各成一条。 */
export async function cluster(articles: Article[], config: Config): Promise<DigestItem[]> {
  if (articles.length < 2) return singletons(articles);

  const list = articles
    .map((a, i) => `${i}. [${a.account}] ${a.title} — ${a.content.slice(0, 120).replace(/\n/g, " ")}`)
    .join("\n");
  try {
    const raw = await chatJson<{ groups?: unknown }>(
      { apiKey: config.deepseekApiKey, baseUrl: config.deepseekBaseUrl, model: config.deepseekModel },
      SYSTEM,
      list,
    );
    if (!validGroups(raw.groups, articles.length)) {
      console.error("[cluster] LLM 分组结果无效，降级为不合并");
      return singletons(articles);
    }
    return raw.groups.map((indices) => {
      const sources = indices.map((i) => articles[i]);
      return { sources, primaryTitle: sources[0].title };
    });
  } catch {
    console.error("[cluster] 聚类失败，降级为不合并");
    return singletons(articles);
  }
}
