import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { Article } from "./types.js";

/** 去重存储：按文章 id（URL）记录已处理，持久化为 JSON 文件 */
export class SeenStore {
  private seen: Set<string>;

  constructor(private filePath: string) {
    this.seen = existsSync(filePath)
      ? new Set(JSON.parse(readFileSync(filePath, "utf-8")) as string[])
      : new Set();
  }

  /** 只保留没见过的新文章 */
  filterNew(articles: Article[]): Article[] {
    return articles.filter((a) => !this.seen.has(a.id));
  }

  /** 标记为已处理并持久化（推送成功后才调用，避免中途失败丢文章） */
  markSeen(articles: Article[]): void {
    for (const a of articles) this.seen.add(a.id);
    mkdirSync(dirname(this.filePath), { recursive: true });
    writeFileSync(this.filePath, JSON.stringify([...this.seen], null, 2), "utf-8");
  }
}
