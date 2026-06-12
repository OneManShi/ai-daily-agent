import { test } from "node:test";
import assert from "node:assert/strict";
import { cluster, validGroups } from "../src/cluster.js";
import { group } from "../src/group.js";
import type { Article, Config, DigestEntry, Summary } from "../src/types.js";

function art(id: string, title: string): Article {
  return { id, url: id, title, account: "号", publishedAt: "2026-06-12", content: "内容" };
}

function sum(topic: string): Summary {
  return { outline: [], deepRead: "x", quiz: [], topic, refs: [], interviewPoints: [] };
}

const TOPICS = ["Agent", "RAG", "行业动态"];

test("validGroups 校验：合法分组通过，缺漏/重复/越界拒绝", () => {
  assert.equal(validGroups([[0, 2], [1]], 3), true);
  assert.equal(validGroups([[0], [1]], 3), false); // 缺 2
  assert.equal(validGroups([[0, 0], [1, 2]], 3), false); // 重复
  assert.equal(validGroups([[0, 3], [1, 2]], 3), false); // 越界
  assert.equal(validGroups("junk", 2), false);
});

test("cluster：LLM 不可达时降级为每篇各成一条", async () => {
  const cfg = {
    deepseekApiKey: "fake",
    deepseekBaseUrl: "http://127.0.0.1:1", // 必然连不上
    deepseekModel: "m",
    topics: TOPICS,
  } as Config;
  const items = await cluster([art("a", "甲"), art("b", "乙")], cfg);
  assert.equal(items.length, 2);
  assert.equal(items[0].sources.length, 1);
});

test("cluster：单篇直接返回，不调 LLM", async () => {
  const items = await cluster([art("a", "甲")], {} as Config);
  assert.equal(items.length, 1);
});

test("group：按主题归类，顺序跟随配置清单", () => {
  const entries: DigestEntry[] = [
    { item: { sources: [art("1", "t1")], primaryTitle: "t1" }, summary: sum("行业动态") },
    { item: { sources: [art("2", "t2")], primaryTitle: "t2" }, summary: sum("Agent") },
    { item: { sources: [art("3", "t3")], primaryTitle: "t3" }, summary: sum("Agent") },
  ];
  const d = group(entries, TOPICS, "2026-06-12");
  assert.equal(d.isEmpty, false);
  assert.deepEqual(d.groups.map((g) => g.topic), ["Agent", "行业动态"]);
  assert.equal(d.groups[0].items.length, 2);
});

test("group：空输入 → isEmpty", () => {
  const d = group([], TOPICS, "2026-06-12");
  assert.equal(d.isEmpty, true);
  assert.equal(d.groups.length, 0);
});
