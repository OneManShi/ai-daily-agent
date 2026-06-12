import "dotenv/config";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Config } from "./types.js";

const PROJECT_ROOT = resolve(import.meta.dirname, "..");

/** 非密钥配置（可被 config.local.json 覆盖） */
const DEFAULTS = {
  // 用 JSON Feed 格式：items 自带 author.name（公众号名），rss/atom 格式没有
  feedUrls: ["http://127.0.0.1:4000/feeds/all.json"],
  feedLimit: 20,
  contentMaxChars: 8000,
  deepseekModel: "deepseek-chat",
  deepseekBaseUrl: "https://api.deepseek.com",
  outputDir: resolve(PROJECT_ROOT, "日报"),
  seenFile: resolve(PROJECT_ROOT, "data", "seen.json"),
  topics: ["Agent", "RAG", "多模态", "大模型与训练", "工程实践", "面试经验", "行业动态"],
};

/**
 * 读取配置：DEFAULTS ← config.local.json（可选）← .env 密钥。
 * 缺密钥时报错并指明缺哪个。
 */
export function loadConfig(): Config {
  let overrides: Partial<typeof DEFAULTS> = {};
  const localPath = resolve(PROJECT_ROOT, "config.local.json");
  if (existsSync(localPath)) {
    overrides = JSON.parse(readFileSync(localPath, "utf-8"));
  }

  const deepseekApiKey = process.env.DEEPSEEK_API_KEY ?? "";
  const serverChanKey = process.env.SERVERCHAN_KEY ?? "";
  const missing: string[] = [];
  if (!deepseekApiKey) missing.push("DEEPSEEK_API_KEY");
  if (!serverChanKey) missing.push("SERVERCHAN_KEY");
  if (missing.length > 0) {
    throw new Error(
      `缺少必需的环境变量：${missing.join("、")}。请在项目根目录 .env 文件中配置。`,
    );
  }

  return { ...DEFAULTS, ...overrides, deepseekApiKey, serverChanKey };
}
