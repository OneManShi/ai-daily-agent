# AI 公众号学习日报 Agent

每天自动把你订阅的 AI 公众号文章变成「能学到东西」的日报：

- 📋 **结构化大纲** — 3 秒抓住文章骨架
- 📖 **技术精读** — 新方法/原理/跑分/与已有方案的区别，保留 arXiv、GitHub 链接和术语中英对照
- 🎯 **面试考点** — 面试官会怎么问 + 高分回答要点（面经类文章全量提炼）
- ✍️ **自测题** — 点击展开答案，逼自己过脑
- 同一新闻多号同发自动**合并**，按主题（Agent / RAG / 多模态…）**分组**

**电脑**看好看的 HTML 日报，**手机**微信收完整内容，每天 8:00 自动送达。

```
微信读书(关注公众号) → wewe-rss(Docker) → 本 agent → DeepSeek 精读
                                              ├→ 日报/YYYY-MM-DD.html（电脑）
                                              └→ Server酱 → 微信（手机）
```

> **原理**：微信公众号没有公开接口。绕道方案是用「微信读书」订阅公众号，
> 再用开源项目 [wewe-rss](https://github.com/cooderl/wewe-rss) 把微信读书的内容转成标准 RSS。
> 文章同步有几小时延迟，对日报场景无影响。

---

## 环境要求

| 依赖 | 版本 | 用途 |
|---|---|---|
| [Node.js](https://nodejs.org) | ≥ 20（建议 22+） | 运行 agent |
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) | 任意近期版本 | 跑 wewe-rss |
| 微信读书账号 | — | 数据源（手机装好微信读书 App） |
| [DeepSeek API key](https://platform.deepseek.com) | — | 文章精读（极便宜，一天几分钱） |
| [Server酱 SendKey](https://sct.ftqq.com) | — | 微信推送（免费额度够个人用） |

仅在 Windows 上测试过；macOS/Linux 理论可用（定时任务部分换成 cron）。

---

## 从零搭建（一次性，约 20 分钟）

### 第 1 步：克隆并安装依赖

```bash
git clone https://github.com/<你的用户名>/ai-daily-agent.git
cd ai-daily-agent
npm install
```

### 第 2 步：跑起 wewe-rss（数据源）

```bash
cd wewe-rss
# 先设置管理密码：新建 wewe-rss/.env 文件，内容一行：
#   WEWE_AUTH_CODE=你自己定一个密码
docker compose up -d
```

> 国内拉镜像失败时：要么给 Docker Desktop 配代理（Settings → Resources → Proxies），
> 要么配 registry-mirrors 镜像加速。

然后：

1. 浏览器打开 **http://localhost:4000**，用上面的密码登录
2. **账号管理 → 添加账号** → 手机微信扫码登录微信读书
   （⚠️ 不要勾选「24 小时后自动退出」）
3. **公众号源 → 添加**：手机微信打开目标公众号任意一篇文章 → 右上角「···」→ 复制链接 → 粘贴提交
   （⚠️ 一个一个慢慢加，加太快会被微信读书封控）
4. 验证：浏览器开 `http://localhost:4000/feeds/all.json?limit=2` 能看到文章 JSON 即成功
   （⚠️ 别不带 limit 直接开 all.rss——全文模式单篇约 3MB，浏览器会内存爆掉）

最后把 Docker Desktop 设为开机自启：Settings → General → 勾选
**Start Docker Desktop when you sign in**。wewe-rss 容器配置了 `restart: unless-stopped`，会自动跟着起。

### 第 3 步：配置密钥

```bash
cd ..                # 回到项目根目录
copy .env.example .env
```

编辑 `.env` 填入两个值：

```ini
# https://platform.deepseek.com → API Keys → 创建（充 10 元能用几个月）
DEEPSEEK_API_KEY=sk-xxxxxxxx

# https://sct.ftqq.com → 微信扫码登录 → SendKey 页面复制；并按提示关注其公众号用于收消息
SERVERCHAN_KEY=SCTxxxxxxxx
```

> `.env`、`wewe-rss/.env`、去重记录、日报输出、日志均已在 `.gitignore` 中，不会被提交。

### 第 4 步：手动跑一次验证

```bash
npm start
```

正常输出：

```
[pipeline] 2026-06-12 开始
[feed] http://127.0.0.1:4000/feeds/all.json → 20 篇
[pipeline] 拉取 20 篇，其中新文章 20 篇
[pipeline] 聚合为 15 条
[pipeline] 总结 1/15：...
[pipeline] HTML 日报已生成：...\日报\2026-06-12.html
[push] 微信推送成功
[pipeline] 完成
```

检查：`日报/` 文件夹出现当天 HTML（双击打开），手机微信收到推送。

### 第 5 步：注册每天 8:00 自动运行（Windows）

PowerShell 执行（路径按你的实际位置改）：

```powershell
schtasks /Create /TN "AI学习日报" /TR "E:\projects\ai-daily-agent\run.bat" /SC DAILY /ST 08:00 /F
```

验证注册：`schtasks /Query /TN "AI学习日报"`。
手动触发测试：`schtasks /Run /TN "AI学习日报"`，日志在 `logs/YYYY-MM-DD.log`。

---

## 日常使用

什么都不用做。每天 8:00 后：

- **手机**：微信收到「AI 学习日报 · N 条新内容」，点开即完整内容
- **电脑**：打开 `日报/当天日期.html`（样式更好，自测题可点击展开）
- 当天没有新文章会收到「今日无更新」

**新增公众号**：微信读书关注 → localhost:4000 后台贴文章链接，其余全自动。

---

## 自定义配置

非密钥配置在项目根目录新建 `config.local.json` 覆盖（默认值见 [src/config.ts](src/config.ts)）：

```json
{
  "feedLimit": 30,
  "contentMaxChars": 10000,
  "topics": ["Agent", "RAG", "多模态", "大模型与训练", "工程实践", "面试经验", "行业动态"]
}
```

| 配置项 | 默认 | 说明 |
|---|---|---|
| `feedUrls` | `["http://127.0.0.1:4000/feeds/all.json"]` | 数据源（必须是 JSON Feed 格式，rss/atom 缺公众号名） |
| `feedLimit` | 20 | 每次拉取条数上限 |
| `contentMaxChars` | 8000 | 喂给 LLM 前正文截断长度 |
| `deepseekModel` | `deepseek-chat` | 模型名 |
| `topics` | 见上 | 主题分类（影响分组与 LLM 打标签） |
| `outputDir` | `日报/` | HTML 输出目录 |

改运行时间：删掉重建计划任务，换 `/ST` 的值即可。

---

## 项目结构

```
src/
├─ index.ts        # 入口
├─ pipeline.ts     # 主流程：拉取→去重→聚合→总结→分组→渲染→推送→标记已读
├─ config.ts       # 配置（DEFAULTS + config.local.json + .env）
├─ types.ts        # 共享类型
├─ feed.ts         # 拉 wewe-rss JSON Feed，HTML 抽纯文本+截断
├─ store.ts        # 去重（data/seen.json，按文章 URL）
├─ cluster.ts      # 同主题文章合并（LLM 判断，失败降级不合并）
├─ summarize.ts    # DeepSeek 精读：大纲+精读+面试考点+自测（含 prompt）
├─ group.ts        # 按主题分组
├─ render-html.ts  # HTML 日报渲染
└─ push-wechat.ts  # Server酱推送（超长自动降级紧凑形态）
```

**容错设计**：单个 feed 失败跳过；LLM 失败重试 2 次后降级（保留标题链接）；
推送失败不影响本地 HTML；**推送成功后才标记已读**，中途崩溃下次会重新处理。

## 测试

```bash
npm test    # 14 个单测，全部离线，不耗 API
```

---

## 常见问题

**早上没收到推送？** 按顺序查：
1. Docker Desktop 在跑吗？`docker ps` 能看到 wewe-rss 吗？
2. `logs/当天.log` 里报了什么错？
3. 计划任务跑了吗？`schtasks /Query /TN "AI学习日报" /V /FO LIST`，看 Last Result（0 = 成功）

**想看某天的旧日报？** `日报/` 文件夹按日期存着所有历史。

**精读质量不满意？** prompt 在 [src/summarize.ts](src/summarize.ts) 的 `buildSystemPrompt`，按口味调。

**微信读书同步慢？** 正常，公众号文章同步到微信读书有几小时延迟，日报场景无影响。
