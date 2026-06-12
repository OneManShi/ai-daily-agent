import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SeenStore } from "../src/store.js";
import type { Article } from "../src/types.js";

function art(id: string): Article {
  return { id, url: id, title: "t", account: "a", publishedAt: "2026-06-12", content: "c" };
}

test("filterNew 放行新文章，markSeen 后过滤掉", () => {
  const dir = mkdtempSync(join(tmpdir(), "seen-"));
  const file = join(dir, "seen.json");
  try {
    const store = new SeenStore(file);
    const arts = [art("u1"), art("u2")];
    assert.equal(store.filterNew(arts).length, 2);

    store.markSeen(arts);
    assert.equal(store.filterNew(arts).length, 0);

    // 新实例从文件恢复（持久化生效）
    const store2 = new SeenStore(file);
    assert.equal(store2.filterNew([art("u1"), art("u3")]).length, 1);
    assert.equal(store2.filterNew([art("u1"), art("u3")])[0].id, "u3");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
