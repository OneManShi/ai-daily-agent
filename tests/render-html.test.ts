import { test } from "node:test";
import assert from "node:assert/strict";
import { renderHtml } from "../src/render-html.js";
import type { Digest } from "../src/types.js";

const SAMPLE: Digest = {
  date: "2026-06-12",
  isEmpty: false,
  groups: [
    {
      topic: "Agent",
      items: [
        {
          item: {
            primaryTitle: "OpenAI 发布 AgentKit 2.0：多智能体编排新范式",
            sources: [
              {
                id: "u1", url: "https://mp.weixin.qq.com/s/aaa", title: "OpenAI 发布 AgentKit 2.0",
                account: "新智元", publishedAt: "2026-06-11", content: "",
              },
              {
                id: "u2", url: "https://mp.weixin.qq.com/s/bbb", title: "AgentKit 2.0 深度解读",
                account: "机器之心", publishedAt: "2026-06-11", content: "",
              },
            ],
          },
          summary: {
            outline: ["AgentKit 2.0 核心变化", "  - 声明式编排 DSL", "  - 内置状态持久化", "与 LangGraph 对比"],
            deepRead:
              "**AgentKit 2.0** 引入了声明式编排（declarative orchestration）……\n\n关键指标：在 SWE-bench 上达到 **62.3%**，相比 1.x 提升 9 个点。详见 [论文](https://arxiv.org/abs/2606.01234)。\n\n与 LangGraph 的区别在于 `checkpoint` 机制内置于运行时，无需手动管理。",
            quiz: [
              { q: "AgentKit 2.0 的编排方式与 1.x 最大的区别是什么？", a: "从命令式改为**声明式 DSL**，依赖关系由运行时解析。" },
              { q: "它在 SWE-bench 上的成绩是多少？", a: "62.3%，比 1.x 提升约 9 个百分点。" },
            ],
            topic: "Agent",
            refs: ["https://arxiv.org/abs/2606.01234", "https://github.com/openai/agentkit"],
            interviewPoints: [
              { q: "讲讲声明式编排相比命令式的优劣", a: "声明式让运行时掌握全图可自动并行与容错，但牺牲细粒度控制。" },
            ],
          },
        },
      ],
    },
    {
      topic: "行业动态",
      items: [
        {
          item: {
            primaryTitle: "某大厂 AI 团队招聘启事",
            sources: [
              {
                id: "u3", url: "https://mp.weixin.qq.com/s/ccc", title: "某大厂 AI 团队招聘启事",
                account: "波哥聊大模型", publishedAt: "2026-06-11", content: "",
              },
            ],
          },
          summary: {
            outline: [],
            deepRead: "本文无技术干货：一篇招聘启事，岗位为大模型算法工程师。",
            quiz: [],
            topic: "行业动态",
            refs: [],
            interviewPoints: [],
          },
        },
      ],
    },
  ],
};

test("renderHtml 包含关键结构", () => {
  const html = renderHtml(SAMPLE);
  assert.match(html, /AI 学习日报/);
  assert.match(html, /2026-06-12/);
  assert.match(html, /Agent/);
  assert.match(html, /2 篇合并/); // 合并徽章
  assert.match(html, /<details/); // 自测可展开
  assert.match(html, /arxiv\.org/); // refs 保留
  assert.match(html, /新智元/);
  assert.match(html, /<strong>62\.3%<\/strong>/); // markdown 渲染生效
  assert.match(html, /面试考点/); // 面试板块
  assert.match(html, /讲讲声明式编排相比命令式的优劣/);
});

test("renderHtml 空日报", () => {
  const html = renderHtml({ date: "2026-06-12", isEmpty: true, groups: [] });
  assert.match(html, /今日无新文章/);
});

test("renderHtml 转义恶意内容", () => {
  const d: Digest = {
    date: "2026-06-12", isEmpty: false,
    groups: [{
      topic: "Agent",
      items: [{
        item: {
          primaryTitle: "<script>alert(1)</script>",
          sources: [{ id: "x", url: "https://e.com", title: "<b>t</b>", account: "号", publishedAt: "", content: "" }],
        },
        summary: { outline: ["<img onerror>"], deepRead: "", quiz: [], topic: "Agent", refs: [], interviewPoints: [] },
      }],
    }],
  };
  const html = renderHtml(d);
  assert.doesNotMatch(html, /<script>alert/);
  assert.match(html, /&lt;script&gt;/);
});
