// 临时脚本：用假数据生成一份样例日报供肉眼检查样式
import { mkdirSync, writeFileSync } from "node:fs";
import { renderHtml } from "./src/render-html.js";
import type { Digest } from "./src/types.js";

const sample: Digest = {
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
              { id: "u1", url: "https://mp.weixin.qq.com/s/aaa", title: "OpenAI 发布 AgentKit 2.0", account: "新智元", publishedAt: "2026-06-11", content: "" },
              { id: "u2", url: "https://mp.weixin.qq.com/s/bbb", title: "AgentKit 2.0 深度解读：声明式编排意味着什么", account: "机器之心", publishedAt: "2026-06-11", content: "" },
            ],
          },
          summary: {
            outline: ["AgentKit 2.0 核心变化", "  - 声明式编排 DSL，依赖关系由运行时解析", "  - 内置 checkpoint 状态持久化", "与 LangGraph 的对比", "对 Agent 工程实践的影响"],
            deepRead: "**AgentKit 2.0** 最大的变化是把多智能体编排从命令式改成了**声明式（declarative orchestration）**：开发者声明各 agent 的能力与依赖，运行时自动解析执行图，类似从「手写循环」到「SQL」的转变。\n\n核心机制有两个：\n\n1. **编排 DSL**：用 YAML/TS 声明 agent 拓扑，运行时构建 DAG 并自动并行化无依赖节点。\n2. **内置 checkpoint**：每个 agent 步骤的状态自动持久化（checkpointing），崩溃后可从断点恢复——这在 LangGraph 里需要手动配置 `MemorySaver`，而 AgentKit 把它做进了运行时。\n\n关键结果：在 **SWE-bench** 上达到 **62.3%**（1.x 为 53.1%，提升约 9 个点）；多 agent 并行调度使端到端延迟下降 **40%**。\n\n与已有方案的区别：LangGraph 灵活但样板代码多；AgentKit 2.0 牺牲一定灵活性换取声明式的简洁与内置容错，适合生产环境的标准化编排。",
            quiz: [
              { q: "AgentKit 2.0 的编排方式与 1.x 最大的区别是什么？", a: "从命令式改为**声明式 DSL**：开发者只声明 agent 拓扑与依赖，执行图由运行时解析并自动并行化。" },
              { q: "它的 checkpoint 机制和 LangGraph 的做法有何不同？", a: "AgentKit 2.0 把状态持久化内置于运行时，自动进行；LangGraph 需要手动配置 MemorySaver 等组件。" },
              { q: "它在 SWE-bench 上的成绩是多少？", a: "62.3%，比 1.x 的 53.1% 提升约 9 个百分点。" },
            ],
            topic: "Agent",
            refs: ["https://arxiv.org/abs/2606.01234", "https://github.com/openai/agentkit"],
            interviewPoints: [
              { q: "多智能体编排里，声明式和命令式各有什么优劣？你会怎么选？", a: "声明式：运行时掌握全图，可自动并行、断点恢复，适合标准化生产流程；命令式：细粒度控制强，适合高度定制逻辑。回答时给出场景化选择标准是加分项。" },
              { q: "Agent 系统的状态持久化为什么重要？怎么做？", a: "长流程 Agent 中途崩溃代价高，checkpoint 让任务可从断点恢复。实现上分运行时内置（AgentKit 2.0）与手动配置（LangGraph MemorySaver），可对比阐述。" },
            ],
          },
        },
      ],
    },
    {
      topic: "面试经验",
      items: [
        {
          item: {
            primaryTitle: "【2026年6月面试复盘】面 Agent 岗的这段日子",
            sources: [
              { id: "u5", url: "https://mp.weixin.qq.com/s/eee", title: "【2026年6月面试复盘】面 Agent 岗的这段日子", account: "波哥聊大模型", publishedAt: "2026-06-11", content: "" },
            ],
          },
          summary: {
            outline: ["面试公司与轮次概览", "高频考点：Agent 记忆与工具调用", "系统设计题：多 Agent 协作排查链路"],
            deepRead: "作者复盘了 6 月面试 Agent 岗的经历，覆盖 4 家公司 9 轮面试。高频考点集中在 **Agent 记忆机制**（短期 scratchpad vs 长期向量记忆）、**工具调用可靠性**（schema 约束、重试与幂等）和 **多 Agent 协作的失败模式**。",
            quiz: [],
            topic: "面试经验",
            refs: [],
            interviewPoints: [
              { q: "Agent 的记忆机制怎么设计？短期和长期记忆怎么配合？", a: "短期用对话内 scratchpad 保留推理中间态；长期用向量库存关键事实+定期摘要压缩。亮点：谈记忆写入的选择策略（什么值得记）。" },
              { q: "工具调用失败了怎么办？怎么保证可靠性？", a: "三层：schema 严格校验入参 → 失败分类（可重试/不可重试）+ 指数退避 → 幂等设计防止重复副作用。" },
              { q: "多 Agent 系统最常见的失败模式是什么？", a: "级联错误（上游 agent 的幻觉被下游放大）。缓解：关键节点加验证 agent、限制传播深度、保留人工审核闸口。" },
            ],
          },
        },
      ],
    },
    {
      topic: "大模型与训练",
      items: [
        {
          item: {
            primaryTitle: "谷歌「边听边译」：流式同传模型 70+ 语言落地",
            sources: [
              { id: "u4", url: "https://mp.weixin.qq.com/s/ddd", title: "谷歌干掉了「等你说完才翻译」！70+语言边听边译", account: "新智元", publishedAt: "2026-06-11", content: "" },
            ],
          },
          summary: {
            outline: ["流式同传（simultaneous translation）的难点", "谷歌的增量解码方案", "覆盖 70+ 语言的工程实现"],
            deepRead: "传统翻译需等整句结束，谷歌新模型用**增量解码（incremental decoding）**实现「边听边译」：模型在音频流到达时持续输出部分译文，并用**可修正前缀（revisable prefix）**机制在后续上下文推翻早期猜测时回改译文。\n\n延迟从句级（2-5s）降到词级（<500ms），BLEU 损失控制在 1.2 以内。",
            quiz: [{ q: "增量解码相比整句翻译的核心权衡是什么？", a: "用少量翻译质量（BLEU -1.2）换取延迟从秒级降到毫秒级，并靠可修正前缀机制弥补早期误判。" }],
            topic: "大模型与训练",
            refs: [],
            interviewPoints: [],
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
              { id: "u3", url: "https://mp.weixin.qq.com/s/ccc", title: "某大厂 AI 团队招聘启事", account: "波哥聊大模型", publishedAt: "2026-06-11", content: "" },
            ],
          },
          summary: { outline: [], deepRead: "本文无技术干货：一篇招聘启事，岗位为大模型算法工程师，要求熟悉 RLHF 与 Agent 框架。", quiz: [], topic: "行业动态", refs: [], interviewPoints: [] },
        },
      ],
    },
  ],
};

mkdirSync("日报", { recursive: true });
writeFileSync("日报/preview.html", renderHtml(sample), "utf-8");
console.log("已生成 日报/preview.html");
