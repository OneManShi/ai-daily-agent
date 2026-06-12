# AI 公众号学习日报 Agent — 实现路线图（轻量版）

> 这是给「接手写代码的模型/人」的指引文档。配套设计见
> `docs/superpowers/specs/2026-06-12-ai-gzh-daily-agent-design.md`。
> 不是逐步 TDD 计划，而是文件结构 + 搭建顺序 + 接口约定 + 验证点。
> 接手者可在每个接口下自由发挥实现。

**技术栈：** Node.js + TypeScript。RSS 解析、HTTP 请求、DeepSeek/Server酱 调用都用现成 npm 库。

---

## 0. 前置：先把数据源跑通（不写代码，但必须先做）

整个项目的「源头活水」是 wewe-rss 出的 RSS。**先确认能拿到 RSS，再开始写 agent**，否则后面无数据可测。

1. 手机微信读书 App → 关注目标 AI 公众号（机器之心、量子位、新智元、Founder Park 等）。
2. 本机 Docker 跑 wewe-rss（参考其官方 README，通常是 `docker compose up -d` 一类）。
3. 浏览器打开 wewe-rss 管理页 → 扫码登录微信读书账号。
4. 拿到 RSS 地址：每个公众号一个，或一个「全部订阅」聚合 feed。
5. **验证点**：浏览器直接访问 RSS 地址，能看到 XML 文章列表 = 数据源通了。

> 这一步产出的 RSS 地址，填进后面的 `config`。

---

## 1. 文件结构

```
ai-daily-agent/
├─ src/
│  ├─ config.ts          # 读取/校验配置（RSS列表、key、输出目录、运行时间…）
│  ├─ types.ts           # 全项目共享类型：Article / Summary / DigestItem / Group
│  ├─ feed.ts            # 模块①Feed读取器：拉RSS → Article[]
│  ├─ store.ts           # 模块②去重存储：记录/过滤已处理文章
│  ├─ cluster.ts         # 模块③聚合器：同主题文章合并
│  ├─ summarize.ts       # 模块④总结器：调DeepSeek出 大纲+精读+自测
│  ├─ group.ts           # 模块⑤分组器：按主题归类
│  ├─ render-html.ts     # 模块⑥HTML日报生成器
│  ├─ push-wechat.ts     # 模块⑦Server酱推送（markdown）
│  ├─ pipeline.ts        # 主流程：串联①→⑦
│  └─ index.ts           # 入口：读config → 跑pipeline；支持手动运行
├─ templates/
│  └─ daily.html         # HTML日报模板（样式、主题分组、自测可交互）
├─ data/
│  └─ seen.json          # 去重记录（git忽略）
├─ 日报/                  # HTML日报输出（git忽略）
├─ .env                  # 密钥（git忽略）
├─ config.ts 用到的配置   # RSS列表等非密钥配置可放 config.local.json
├─ run.bat               # 手动运行 / 任务计划程序调用
├─ package.json
└─ tsconfig.json
```

**原则：** 一文件一职责；密钥走 `.env` 不入库；纯逻辑（store/cluster/group/render）与外部 IO（feed/summarize/push）分开，方便用假数据测。

---

## 2. 共享类型约定（`types.ts`）

接手者照这个填，保证模块间对得上。字段可增不可乱改名。

```ts
// 一篇原始文章
interface Article {
  id: string;          // 唯一键，用文章URL或其hash
  url: string;
  title: string;
  account: string;     // 公众号名
  publishedAt: string; // ISO时间
  content: string;     // 正文纯文本（已去HTML）
}

// 聚合后的一条（可能由多篇同主题文章合并）
interface DigestItem {
  sources: Article[];  // 含1篇或多篇
  primaryTitle: string;
}

// 总结器对一个 DigestItem 的产出（A+C+D）
interface Summary {
  outline: string[];           // D 结构化大纲（层级用缩进或前缀表达）
  deepRead: string;            // A 技术精读（markdown，保留arXiv/GitHub链接、术语）
  quiz: { q: string; a: string }[]; // C 自测题
  topic: string;               // 主题标签（Agent/RAG/多模态/训练/行业…）
  refs: string[];              // 抽取出的论文/仓库链接
}

// 最终日报数据
interface Digest {
  date: string;
  groups: { topic: string; items: { item: DigestItem; summary: Summary }[] }[];
  isEmpty: boolean;            // 当天无新文章
}
```

---

## 3. 各模块接口约定

| 模块 | 函数签名（建议） | 关键要求 |
|------|------------------|----------|
| config | `loadConfig(): Config` | 缺 key 时报错并提示缺哪个 |
| feed | `fetchAll(urls: string[]): Promise<Article[]>` | 单个URL失败跳过+记日志；正文去HTML |
| store | `filterNew(arts: Article[]): Article[]` / `markSeen(arts)` | 按 id 去重，持久化到 data/seen.json |
| cluster | `cluster(arts: Article[]): Promise<DigestItem[]>` | 默认调DeepSeek按标题+摘要判同主题；失败则退化为「每篇各成一条」 |
| summarize | `summarize(item: DigestItem): Promise<Summary>` | A+C+D **一次调用**返回；失败重试2次，仍失败给降级Summary（标题+链接+「生成失败」）|
| group | `group(pairs): Digest` | 按 summary.topic 归类 |
| render-html | `renderHtml(d: Digest): string` | 套 templates/daily.html；自测点击展开答案 |
| push-wechat | `pushWechat(d: Digest): Promise<void>` | markdown版；超长则按主题/重要度精选或分条；空日报推「今日无更新」|
| pipeline | `run(): Promise<void>` | 串联全部；最后才 markSeen（确保推送成功后再记，避免丢内容）|

---

## 4. 搭建顺序（每步都能单独验证，建议按此推进）

1. **脚手架**：`npm init` + TypeScript + 跑通 `index.ts` 打印 hello。提交。
2. **config + types**：定义类型、读配置。验证：故意缺 key 能报对。提交。
3. **feed**：拉一个真实 RSS 打印文章数和首条标题。验证：能看到真实文章。提交。
4. **store**：跑两次 feed，第二次 filterNew 返回空（都已见过）。验证：去重生效。提交。
5. **summarize**：拿一篇真实文章调 DeepSeek，打印 outline/deepRead/quiz。验证：内容是技术干货、链接没丢。**这步最关键，重点调 prompt 质量。** 提交。
6. **cluster + group**：喂多篇（含同一新闻的两篇）验证能合并、能按主题分组。提交。
7. **render-html**：生成一个 `日报/YYYY-MM-DD.html`，浏览器打开好看、自测能点开。验证：样式 OK。提交。
8. **push-wechat**：真发一条到自己微信。验证：手机收到、点开能读全文；再测一次空日报推「今日无更新」。提交。
9. **pipeline + index**：串起来跑一次真实端到端。提交。
10. **run.bat + 任务计划程序**：配每天 08:00 自动跑。验证：手动触发任务能成功。提交。

---

## 5. 重点提示（接手者容易踩的坑）

- **⚠️ feed 极大（实测发现）**：wewe-rss 开了 `FEED_MODE=fulltext`，每篇文章的 `content:encoded`
  是一整页完整 HTML（含脚本/样式/内嵌图，**单篇约 3MB，2 篇就 5.9MB**）。因此：
  - 拉取时**务必用 `?limit=N` 限制条数**（如 `all.rss?limit=20`），别一次拉全部。
  - 拿到后**立刻用 readability / html-to-text 类库抽出正文纯文本**，丢掉脚本样式，
    再按配置上限截断，才喂给 DeepSeek。否则又贵又爆 token。
  - 别在浏览器里直接开 all.rss（会 OOM 崩溃），调试时加 `?limit=2`。
  - 实测可用的拉取方式：`curl --noproxy '*' "http://127.0.0.1:4000/feeds/all.rss?limit=2"`
    （本机有代理，agent 调用时要绕过代理直连 localhost）。
- **prompt 是这个项目的灵魂**（第5步）。总结器 prompt 要明确：面向 AI 技术读者，提取新方法/原理/结果/与已有方案区别，**保留 arXiv/GitHub/模型名/术语中英对照**，不要泛泛复述。多拿几篇真实文章调到满意。
- **markSeen 放在最后**：推送成功后才标记已读，否则中途失败会永久丢掉那批文章。
- **正文截断**：公众号长文很长，喂 DeepSeek 前按配置上限截断，控制 token。
- **Server酱 长度上限**：当天文章多会超限，要有精选/分条逻辑，别让推送整个失败。
- **密钥安全**：DeepSeek key、Server酱 key 一律走 `.env`，确认在 `.gitignore` 里。
- **时间/编码**：Windows 下注意中文文件名和 UTF-8；任务计划程序的工作目录要设对。

---

## 6. 验收标准（全部满足即完成）

- [ ] 浏览器能访问 wewe-rss 的 RSS，agent 能拉到真实文章
- [ ] 连跑两次不重复推送（去重生效）
- [ ] 每篇产出含 大纲 + 技术精读（含链接） + 自测题
- [ ] 同一新闻多号能合并；按主题分组
- [ ] 电脑 HTML 日报样式好看、自测可点开
- [ ] 手机微信收到，点开能读完整精读
- [ ] 当天无新文章时推「今日无更新」
- [ ] Windows 任务计划程序每天自动跑通
