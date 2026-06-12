import type { Digest, DigestEntry } from "./types.js";

/** 按 summary.topic 归类成最终日报数据。主题顺序跟随配置清单。 */
export function group(entries: DigestEntry[], topics: string[], date: string): Digest {
  const byTopic = new Map<string, DigestEntry[]>();
  for (const e of entries) {
    const t = e.summary.topic;
    if (!byTopic.has(t)) byTopic.set(t, []);
    byTopic.get(t)!.push(e);
  }
  // 配置清单里的主题按序排列；不在清单里的（理论上不会有）排最后
  const ordered = [...topics.filter((t) => byTopic.has(t)), ...[...byTopic.keys()].filter((t) => !topics.includes(t))];
  return {
    date,
    groups: ordered.map((topic) => ({ topic, items: byTopic.get(topic)! })),
    isEmpty: entries.length === 0,
  };
}
