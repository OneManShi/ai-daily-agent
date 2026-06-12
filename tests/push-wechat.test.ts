import { test } from "node:test";
import assert from "node:assert/strict";
import { renderMarkdown } from "../src/push-wechat.js";
import type { Digest, DigestEntry } from "../src/types.js";

function entry(title: string, deepRead: string): DigestEntry {
  return {
    item: {
      primaryTitle: title,
      sources: [{ id: title, url: `https://mp.weixin.qq.com/s/${title}`, title, account: "号", publishedAt: "", content: "" }],
    },
    summary: {
      outline: ["要点"],
      deepRead,
      quiz: [{ q: "问", a: "答" }],
      topic: "Agent",
      refs: ["https://arxiv.org/abs/1"],
      interviewPoints: [{ q: "面试问", a: "面试答" }],
    },
  };
}

test("renderMarkdown 空日报", () => {
  const { title, desp } = renderMarkdown({ date: "2026-06-12", isEmpty: true, groups: [] });
  assert.match(title, /今日无更新/);
  assert.match(desp, /没有新文章/);
});

test("renderMarkdown 完整形态包含全部板块", () => {
  const d: Digest = {
    date: "2026-06-12", isEmpty: false,
    groups: [{ topic: "Agent", items: [entry("标题甲", "正文内容")] }],
  };
  const { title, desp } = renderMarkdown(d);
  assert.match(title, /1 条新内容/);
  assert.match(desp, /## Agent/);
  assert.match(desp, /### 标题甲/);
  assert.match(desp, /📋 大纲/);
  assert.match(desp, /🎯 面试考点/);
  assert.match(desp, /✍️ 自测/);
  assert.match(desp, /arxiv\.org/);
});

test("renderMarkdown 超长自动降级紧凑并不超预算", () => {
  const long = "很长的正文".repeat(1500); // 单条约 9000 字
  const d: Digest = {
    date: "2026-06-12", isEmpty: false,
    groups: [{ topic: "Agent", items: Array.from({ length: 8 }, (_, i) => entry(`文${i}`, long)) }],
  };
  const { desp } = renderMarkdown(d);
  assert.ok(desp.length <= 28200, `长度 ${desp.length} 应在预算内`);
  // 前面的条目保持完整形态，后面的降级为紧凑列表项
  assert.match(desp, /### 文0/);
  assert.match(desp, /- \*\*文7\*\*/);
});
