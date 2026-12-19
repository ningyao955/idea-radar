# IdeaRadar · AI 产品点子六维雷达评估工作台

专为 AI 创作者与独立开发者打造的创意体检工具：输入产品点子，通过真实大模型生成交互式六维雷达图评分、分维度深度诊断与 72 小时 MVP 行动清单。

## 核心特性

- **多预设评估模板 + 自定义六维**：内置「AI 工具 / 独立产品」「B2B / 效率 SaaS」「内容 / 社区 / IP」「创投 / 商业计划」4 套模板，支持随时自定义维度名称、评判标准与权重。
- **交互式六维雷达图**：支持 70 分健康基准线、顶点与粉彩诊断卡片悬停/点击双向联动、一键复制 Markdown 报告。
- **生产级 API 安全与防刷体系**：
  - **密钥隔离**：默认使用 DeepSeek，API Key 仅保存在 Cloudflare 加密 Secret（`LLM_API_KEY`），绝不进入代码、仓库、日志或前端响应。
  - **双层限流与账单熔断**：Cloudflare 原生 `ratelimits` 边缘突发限流（单 IP 3 次/分、全站 15 次/分）+ Cloudflare KV 每日配额（默认单 IP 10 次/天、全站硬顶 200 次/天，北京时间次日 00:00 重置）。
  - **防盗刷与防 Token 轰炸**：强制同源来源校验、16 KB 请求体限制、1500 字输入上限、`max_tokens: 1800` 硬限制、自定义接口防 SSRF 校验。
  - **自带 Key（BYOK）**：访客用完当天免费额度或想用其他模型（OpenAI / Gemini / 硅基流动 / OpenRouter 等）时，可在「模型与 API」填入自己的 Key 无限使用。

## Cloudflare Workers 配置与发布

### 1. 安全写入 DeepSeek Secret（仅需一次）

在项目目录运行交互式命令，直接向 Cloudflare 写入加密密钥（不会写入任何本地文件或仓库）：

```bash
npx wrangler secret put LLM_API_KEY
```

### 2. 构建与发布

```bash
npm run cf:build
npx opennextjs-cloudflare deploy
```

### 3. 调整每日限额

可在 [wrangler.jsonc](./wrangler.jsonc) 的 `vars` 或 Cloudflare 控制台 **Variables and Secrets** 中随时调整：
- `RATE_LIMIT_IP_DAILY`：单 IP 每日免费次数（默认 `10`）
- `RATE_LIMIT_GLOBAL_DAILY`：全站每日总调用上限 / 账单熔断线（默认 `200`）
- `LLM_BASE_URL` / `LLM_MODEL`：默认 `https://api.deepseek.com/v1` 与 `deepseek-chat`
