import { test } from "node:test";
import assert from "node:assert/strict";
import { normalize } from "../src/summarize.js";

const TOPICS = ["Agent", "RAG", "行业动态"];

test("normalize 规整正常返回", () => {
  const s = normalize(
    {
      outline: ["要点1", "  - 子点"],
      deepRead: "正文",
      quiz: [{ q: "问", a: "答" }],
      topic: "Agent",
      refs: ["https://arxiv.org/abs/1"],
      interviewPoints: [{ q: "面试问法", a: "高分要点" }],
    },
    TOPICS,
  );
  assert.equal(s.topic, "Agent");
  assert.equal(s.quiz.length, 1);
  assert.equal(s.outline.length, 2);
  assert.equal(s.interviewPoints.length, 1);
});

test("normalize 对脏数据逐字段兜底", () => {
  const s = normalize(
    { outline: "不是数组", deepRead: 123, quiz: [{ q: "只有问" }, null], topic: "不在清单里", refs: null },
    TOPICS,
  );
  assert.deepEqual(s.outline, []);
  assert.equal(s.deepRead, "");
  assert.deepEqual(s.quiz, []);
  // 非法 topic 落到清单最后一个（行业动态 = 兜底分类）
  assert.equal(s.topic, "行业动态");
  assert.deepEqual(s.refs, []);
  assert.deepEqual(s.interviewPoints, []);
});
