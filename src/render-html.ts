import { marked } from "marked";
import type { Digest, DigestEntry } from "./types.js";

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function md(s: string): string {
  return marked.parse(s, { async: false });
}

function renderOutline(outline: string[]): string {
  if (outline.length === 0) return "";
  const lis = outline
    .map((line) => {
      const depth = /^\s+/.exec(line)?.[0].length ?? 0;
      const text = line.replace(/^[\s•\-]+/, "");
      return `<li class="${depth > 0 ? "sub" : ""}">${esc(text)}</li>`;
    })
    .join("");
  return `<div class="outline"><div class="outline-label">📋 大纲</div><ul>${lis}</ul></div>`;
}

function renderQuiz(quiz: { q: string; a: string }[]): string {
  if (quiz.length === 0) return "";
  const items = quiz
    .map(
      (x, i) => `
      <details class="quiz-item">
        <summary>Q${i + 1}. ${esc(x.q)}</summary>
        <div class="answer">${md(x.a)}</div>
      </details>`,
    )
    .join("");
  return `<div class="quiz"><div class="quiz-label">✍️ 自测（点击展开答案）</div>${items}</div>`;
}

function renderInterview(points: { q: string; a: string }[]): string {
  if (points.length === 0) return "";
  const items = points
    .map(
      (x) => `
      <details class="iv-item">
        <summary>${esc(x.q)}</summary>
        <div class="answer">${md(x.a)}</div>
      </details>`,
    )
    .join("");
  return `<div class="interview"><div class="iv-label">🎯 面试考点（点击看高分回答）</div>${items}</div>`;
}

function renderRefs(refs: string[]): string {
  if (refs.length === 0) return "";
  const links = refs
    .map((r) => `<a href="${esc(r)}" target="_blank" rel="noopener">${esc(r.replace(/^https?:\/\//, "").slice(0, 60))}</a>`)
    .join("");
  return `<div class="refs"><span class="refs-label">🔗 延伸：</span>${links}</div>`;
}

function renderEntry(e: DigestEntry): string {
  const { item, summary } = e;
  const sources = item.sources
    .map(
      (a) =>
        `<a class="source" href="${esc(a.url)}" target="_blank" rel="noopener"><span class="account">${esc(a.account)}</span>${esc(a.title)}</a>`,
    )
    .join("");
  const merged = item.sources.length > 1 ? `<span class="merged-badge">${item.sources.length} 篇合并</span>` : "";
  return `
  <article class="entry${summary.failed ? " failed" : ""}">
    <h3>${esc(item.primaryTitle)} ${merged}</h3>
    <div class="sources">${sources}</div>
    ${renderOutline(summary.outline)}
    <div class="deep-read">${md(summary.deepRead)}</div>
    ${renderRefs(summary.refs)}
    ${renderInterview(summary.interviewPoints)}
    ${renderQuiz(summary.quiz)}
  </article>`;
}

/** 渲染整份日报为自包含 HTML 字符串 */
export function renderHtml(digest: Digest): string {
  const total = digest.groups.reduce((n, g) => n + g.items.length, 0);
  const body = digest.isEmpty
    ? `<div class="empty">今日无新文章 🍵</div>`
    : digest.groups
        .map(
          (g) => `
      <section>
        <h2><span class="topic-pill">${esc(g.topic)}</span><span class="count">${g.items.length} 条</span></h2>
        ${g.items.map(renderEntry).join("")}
      </section>`,
        )
        .join("");

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AI 学习日报 · ${digest.date}</title>
<style>
  :root {
    --bg: #f7f6f3; --card: #ffffff; --ink: #1a1a1a; --muted: #6b6b6b;
    --accent: #4338ca; --accent-soft: #eef2ff; --border: #e5e3de;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0; background: var(--bg); color: var(--ink);
    font-family: -apple-system, "PingFang SC", "Microsoft YaHei", "Segoe UI", sans-serif;
    line-height: 1.75; font-size: 16px;
  }
  .wrap { max-width: 780px; margin: 0 auto; padding: 32px 20px 80px; }
  header { margin-bottom: 36px; }
  header h1 { font-size: 28px; margin: 0 0 4px; letter-spacing: 0.5px; }
  header .meta { color: var(--muted); font-size: 14px; }
  section { margin-bottom: 44px; }
  h2 { display: flex; align-items: center; gap: 10px; font-size: 18px; margin: 0 0 16px; }
  .topic-pill {
    background: var(--accent); color: #fff; padding: 4px 16px;
    border-radius: 999px; font-size: 15px; font-weight: 600;
  }
  .count { color: var(--muted); font-size: 13px; font-weight: normal; }
  .entry {
    background: var(--card); border: 1px solid var(--border); border-radius: 14px;
    padding: 24px 26px; margin-bottom: 18px;
    box-shadow: 0 1px 3px rgba(0,0,0,0.04);
  }
  .entry.failed { opacity: 0.7; }
  .entry h3 { margin: 0 0 10px; font-size: 18px; line-height: 1.5; }
  .merged-badge {
    background: #fef3c7; color: #92400e; font-size: 12px; font-weight: 600;
    padding: 2px 10px; border-radius: 999px; vertical-align: middle;
  }
  .sources { display: flex; flex-direction: column; gap: 4px; margin-bottom: 14px; }
  .source { color: var(--muted); font-size: 13px; text-decoration: none; }
  .source:hover { color: var(--accent); }
  .account {
    background: var(--accent-soft); color: var(--accent); font-weight: 600;
    padding: 1px 8px; border-radius: 4px; margin-right: 8px; font-size: 12px;
  }
  .outline {
    background: var(--accent-soft); border-radius: 10px; padding: 14px 18px; margin-bottom: 14px;
  }
  .outline-label, .quiz-label { font-size: 13px; font-weight: 700; color: var(--accent); margin-bottom: 6px; }
  .outline ul { margin: 0; padding-left: 20px; font-size: 14.5px; }
  .outline li.sub { list-style: circle; margin-left: 18px; }
  .deep-read { font-size: 15.5px; }
  .deep-read p { margin: 0.6em 0; }
  .deep-read code {
    background: #f1f0ec; padding: 1px 6px; border-radius: 4px;
    font-size: 0.9em; font-family: "Cascadia Code", Consolas, monospace;
  }
  .deep-read a { color: var(--accent); }
  .refs { margin-top: 12px; font-size: 13px; display: flex; flex-wrap: wrap; gap: 8px; align-items: baseline; }
  .refs-label { color: var(--muted); }
  .refs a {
    color: var(--accent); background: var(--accent-soft); text-decoration: none;
    padding: 2px 10px; border-radius: 999px;
  }
  .interview { margin-top: 16px; background: #fff7ed; border: 1px solid #fed7aa; border-radius: 10px; padding: 12px 16px; }
  .iv-label { font-size: 13px; font-weight: 700; color: #c2410c; margin-bottom: 4px; }
  .iv-item {
    background: #fffbf5; border: 1px solid #fed7aa; border-radius: 8px;
    padding: 10px 14px; margin-top: 8px; font-size: 14.5px;
  }
  .iv-item summary { cursor: pointer; font-weight: 600; color: #7c2d12; }
  .iv-item .answer { margin-top: 8px; color: #333; border-left: 3px solid #ea580c; padding-left: 12px; }
  .quiz { margin-top: 16px; border-top: 1px dashed var(--border); padding-top: 12px; }
  .quiz-item {
    background: #fafaf8; border: 1px solid var(--border); border-radius: 8px;
    padding: 10px 14px; margin-top: 8px; font-size: 14.5px;
  }
  .quiz-item summary { cursor: pointer; font-weight: 600; }
  .quiz-item .answer { margin-top: 8px; color: #333; border-left: 3px solid var(--accent); padding-left: 12px; }
  .empty { text-align: center; color: var(--muted); font-size: 18px; padding: 80px 0; }
  footer { text-align: center; color: var(--muted); font-size: 12px; margin-top: 60px; }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <h1>🧠 AI 学习日报</h1>
    <div class="meta">${digest.date} · ${digest.isEmpty ? "无更新" : `${total} 条 · ${digest.groups.length} 个主题`}</div>
  </header>
  ${body}
  <footer>ai-daily-agent · 数据来自微信读书订阅</footer>
</div>
</body>
</html>`;
}
