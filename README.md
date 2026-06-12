# AI 公众号学习日报 Agent

每天自动把你订阅的 AI 公众号文章变成「能学到东西」的日报：
**大纲 + 技术精读 + 面试考点 + 自测题**，电脑出好看的 HTML，手机微信收完整内容。

```
微信读书(关注公众号) → wewe-rss(Docker) → 本agent → DeepSeek精读
                                              ├→ 日报/YYYY-MM-DD.html（电脑）
                                              └→ Server酱 → 微信（手机）
```

## 一次性配置

1. **数据源**：手机微信读书关注目标公众号 → `cd wewe-rss && docker compose up -d`
   → 打开 http://localhost:4000 扫码登录微信读书 → 用文章分享链接添加公众号
2. **密钥**：复制 `.env.example` 为 `.env`，填入
   - `DEEPSEEK_API_KEY`：https://platform.deepseek.com
   - `SERVERCHAN_KEY`：https://sct.ftqq.com
3. **安装依赖**：`npm install`

## 运行

- 手动：双击 `run.bat`（日志在 `logs/`），或 `npm start`
- 自动：注册 Windows 任务计划程序，每天 08:00 跑（管理员 PowerShell）：

```powershell
schtasks /Create /TN "AI学习日报" /TR "E:\projects\ai-daily-agent\run.bat" /SC DAILY /ST 08:00 /F
```

> 注意：wewe-rss 的 Docker 容器须处于运行状态（Docker Desktop 开机自启 + 容器 restart: unless-stopped 已配置）。

## 自定义

非密钥配置可建 `config.local.json` 覆盖默认值（见 `src/config.ts` 的 DEFAULTS）：
feed 地址、拉取条数、正文截断长度、主题分类、输出目录等。

## 测试

`npm test`（14 个单测，全部离线跑，不耗 API）
