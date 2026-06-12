import { convert } from "html-to-text";
import type { Article } from "./types.js";

/** wewe-rss JSON Feed 的 item 结构（只声明用到的字段） */
interface JsonFeedItem {
  id: string;
  url: string;
  title: string;
  content_html?: string;
  date_modified?: string;
  author?: { name?: string };
}

/** 把公众号文章 HTML 抽成纯文本并截断（feed 全文模式单篇约 3MB，必须立刻瘦身） */
export function extractText(html: string, maxChars: number): string {
  const text = convert(html, {
    wordwrap: false,
    selectors: [
      { selector: "img", format: "skip" },
      { selector: "a", options: { ignoreHref: true } },
      { selector: "script", format: "skip" },
      { selector: "style", format: "skip" },
    ],
  });
  // 压掉多余空行
  const cleaned = text.replace(/\n{3,}/g, "\n\n").trim();
  return cleaned.length > maxChars ? cleaned.slice(0, maxChars) + "\n…[正文已截断]" : cleaned;
}

/** 给 feed URL 追加 limit 参数（feed 极大，必须限制条数） */
function withLimit(url: string, limit: number): string {
  const u = new URL(url);
  u.searchParams.set("limit", String(limit));
  return u.toString();
}

/**
 * 拉取所有 feed，解析为 Article[]。
 * 单个 feed 失败：跳过 + 记日志，不影响其他源。
 */
export async function fetchAll(
  urls: string[],
  opts: { limit: number; maxChars: number },
): Promise<Article[]> {
  const articles: Article[] = [];
  for (const url of urls) {
    try {
      const res = await fetch(withLimit(url, opts.limit));
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const feed = (await res.json()) as { items?: JsonFeedItem[] };
      for (const item of feed.items ?? []) {
        if (!item.url || !item.title) continue;
        articles.push({
          id: item.url,
          url: item.url,
          title: item.title,
          account: item.author?.name ?? "未知公众号",
          publishedAt: item.date_modified ?? new Date().toISOString(),
          content: extractText(item.content_html ?? "", opts.maxChars),
        });
      }
      console.log(`[feed] ${url} → ${feed.items?.length ?? 0} 篇`);
    } catch (err) {
      console.error(`[feed] 拉取失败，跳过：${url}`, err instanceof Error ? err.message : err);
    }
  }
  return articles;
}
