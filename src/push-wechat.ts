import type { Digest, DigestEntry } from "./types.js";

/** Server酱 desp 字段长度预算（官方上限约 32KB，留余量） */
const MAX_CHARS = 28000;

function entryFull(e: DigestEntry): string {
  const { item, summary } = e;
  const lines: string[] = [];
  lines.push(`### ${item.primaryTitle}`);
  lines.push(item.sources.map((a) => `> ${a.account} · [原文](${a.url})`).join("\n"));
  if (summary.outline.length > 0) {
    lines.push("**📋 大纲**");
    lines.push(summary.outline.map((o) => `- ${o.trim()}`).join("\n"));
  }
  if (summary.deepRead) lines.push(summary.deepRead);
  if (summary.refs.length > 0) lines.push(`🔗 ${summary.refs.join(" · ")}`);
  if (summary.interviewPoints.length > 0) {
    lines.push("**🎯 面试考点**");
    for (const p of summary.interviewPoints) lines.push(`- **${p.q}**\n  ${p.a}`);
  }
  if (summary.quiz.length > 0) {
    lines.push("**✍️ 自测**");
    for (const [i, x] of summary.quiz.entries()) lines.push(`- Q${i + 1}. ${x.q}\n  *答：${x.a}*`);
  }
  return lines.join("\n\n");
}

/** 紧凑形态：超预算后用（标题+一句话+链接） */
function entryCompact(e: DigestEntry): string {
  const first = e.summary.deepRead.split("\n")[0].slice(0, 80);
  return `- **${e.item.primaryTitle}** — ${first} [原文](${e.item.sources[0].url})`;
}

/**
 * 渲染微信推送的 markdown。超长时后面的条目自动降级为紧凑形态。
 * 导出为纯函数便于单测。
 */
export function renderMarkdown(digest: Digest): { title: string; desp: string } {
  if (digest.isEmpty) {
    return { title: `AI 日报 ${digest.date} · 今日无更新`, desp: "今日订阅的公众号没有新文章 🍵" };
  }
  const total = digest.groups.reduce((n, g) => n + g.items.length, 0);
  const title = `AI 学习日报 ${digest.date} · ${total} 条新内容`;

  const parts: string[] = [];
  let used = 0;
  let compactMode = false;
  for (const g of digest.groups) {
    parts.push(`## ${g.topic}`);
    used += g.topic.length + 4;
    for (const e of g.items) {
      const full = compactMode ? entryCompact(e) : entryFull(e);
      if (!compactMode && used + full.length > MAX_CHARS) {
        compactMode = true; // 预算用完，剩余条目全部紧凑
        const compact = entryCompact(e);
        parts.push(compact);
        used += compact.length;
      } else {
        parts.push(full);
        used += full.length;
      }
    }
  }
  let desp = parts.join("\n\n");
  // 极端兜底：紧凑后仍超长，硬截断
  if (desp.length > MAX_CHARS) desp = desp.slice(0, MAX_CHARS) + "\n\n…（内容过长已截断，完整版见电脑端 HTML 日报）";
  return { title, desp };
}

/** 推送到 Server酱（微信）。失败抛错由调用方记日志（本地 HTML 已生成，不致丢内容）。 */
export async function pushWechat(digest: Digest, sendKey: string): Promise<void> {
  const { title, desp } = renderMarkdown(digest);
  const res = await fetch(`https://sctapi.ftqq.com/${sendKey}.send`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ title: title.slice(0, 32), desp }),
  });
  const data = (await res.json().catch(() => ({}))) as { code?: number; message?: string };
  if (!res.ok || data.code !== 0) {
    throw new Error(`Server酱推送失败：HTTP ${res.status} ${data.message ?? ""}`);
  }
  console.log("[push] 微信推送成功");
}
