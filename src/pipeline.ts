import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { cluster } from "./cluster.js";
import { fetchAll } from "./feed.js";
import { group } from "./group.js";
import { pushWechat } from "./push-wechat.js";
import { renderHtml } from "./render-html.js";
import { SeenStore } from "./store.js";
import { summarize } from "./summarize.js";
import type { Config, DigestEntry } from "./types.js";

function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** 主流程：拉取 → 去重 → 聚合 → 总结 → 分组 → HTML + 推送 → 标记已读 */
export async function run(config: Config): Promise<void> {
  const date = today();
  console.log(`[pipeline] ${date} 开始`);

  // 1. 拉取 + 去重
  const all = await fetchAll(config.feedUrls, { limit: config.feedLimit, maxChars: config.contentMaxChars });
  const store = new SeenStore(config.seenFile);
  const fresh = store.filterNew(all);
  console.log(`[pipeline] 拉取 ${all.length} 篇，其中新文章 ${fresh.length} 篇`);

  // 2. 聚合 → 逐条总结 → 分组
  let entries: DigestEntry[] = [];
  if (fresh.length > 0) {
    const items = await cluster(fresh, config);
    console.log(`[pipeline] 聚合为 ${items.length} 条`);
    entries = [];
    for (const [i, item] of items.entries()) {
      console.log(`[pipeline] 总结 ${i + 1}/${items.length}：${item.primaryTitle.slice(0, 30)}`);
      entries.push({ item, summary: await summarize(item, config) });
    }
  }
  const digest = group(entries, config.topics, date);

  // 3. 生成 HTML 日报（先落盘，保证推送失败时内容不丢）
  mkdirSync(config.outputDir, { recursive: true });
  const htmlPath = join(config.outputDir, `${date}.html`);
  writeFileSync(htmlPath, renderHtml(digest), "utf-8");
  console.log(`[pipeline] HTML 日报已生成：${htmlPath}`);

  // 4. 推送微信（失败只记日志，不中断——HTML 已落盘）
  try {
    await pushWechat(digest, config.serverChanKey);
  } catch (err) {
    console.error("[pipeline] 推送失败（本地日报已生成）：", err instanceof Error ? err.message : err);
  }

  // 5. 最后才标记已读（中途失败的话下次还会重新处理这批文章）
  if (fresh.length > 0) store.markSeen(fresh);
  console.log("[pipeline] 完成");
}
