// 全项目共享类型。字段可增不可乱改名（见 roadmap 第 2 节约定）。

/** 一篇原始文章 */
export interface Article {
  /** 唯一键，用文章 URL */
  id: string;
  url: string;
  title: string;
  /** 公众号名 */
  account: string;
  /** ISO 时间 */
  publishedAt: string;
  /** 正文纯文本（已去 HTML，已截断） */
  content: string;
}

/** 聚合后的一条（可能由多篇同主题文章合并） */
export interface DigestItem {
  /** 含 1 篇或多篇 */
  sources: Article[];
  primaryTitle: string;
}

/** 总结器对一个 DigestItem 的产出（A 精读 + C 自测 + D 大纲） */
export interface Summary {
  /** D 结构化大纲（层级用前缀缩进表达） */
  outline: string[];
  /** A 技术精读（markdown，保留 arXiv/GitHub 链接、术语中英对照） */
  deepRead: string;
  /** C 自测题 */
  quiz: { q: string; a: string }[];
  /** 主题标签：Agent / RAG / 多模态 / 训练方法 / 行业动态 … */
  topic: string;
  /** 抽取出的论文 / 仓库链接 */
  refs: string[];
  /** 面试考点：这篇知识在面试中会怎么被问、该怎么答 */
  interviewPoints: { q: string; a: string }[];
  /** 摘要生成失败时为 true（降级：只有标题+链接） */
  failed?: boolean;
}

/** 一条日报条目 = 聚合条目 + 它的总结 */
export interface DigestEntry {
  item: DigestItem;
  summary: Summary;
}

/** 最终日报数据 */
export interface Digest {
  /** YYYY-MM-DD */
  date: string;
  groups: { topic: string; items: DigestEntry[] }[];
  /** 当天无新文章 */
  isEmpty: boolean;
}

/** 全局配置 */
export interface Config {
  /** wewe-rss 的 RSS 地址列表 */
  feedUrls: string[];
  /** 每个 feed 拉取条数上限（feed 全文模式极大，必须限制） */
  feedLimit: number;
  /** 喂给 LLM 前正文截断字符数 */
  contentMaxChars: number;
  deepseekApiKey: string;
  deepseekModel: string;
  deepseekBaseUrl: string;
  /** Server酱 SendKey */
  serverChanKey: string;
  /** HTML 日报输出目录 */
  outputDir: string;
  /** 去重记录文件路径 */
  seenFile: string;
  /** 主题分类清单 */
  topics: string[];
}
