# IdeaRadar · AI 产品点子六维雷达评估工作台

专为 AI 创作者与独立开发者打造的创意体检工具：输入产品点子，即时生成交互式六维雷达图评分、分维度深度诊断与 72 小时 MVP 行动清单。

## 核心特性

- **多预设评估模板 + 自定义六维**：内置「AI 工具 / 独立产品」「B2B / 效率 SaaS」「内容 / 社区 / IP」「创投 / 商业计划」4 套模板，并支持随时自定义任意维度的名称、评判标准与加权系数。
- **交互式六维雷达图**：支持 70 分健康基准线对比、雷达顶点与粉彩诊断卡片悬停/点击双向联动、一键复制完整 Markdown 评估报告。
- **通用大模型 API + 开箱即用演示模式**：内置智能演示引擎无需 API Key 即可体验；支持在页面「模型与 API」或环境变量中接入 DeepSeek、OpenAI、Google Gemini、硅基流动、OpenRouter 或本地 Ollama 等任意 OpenAI 兼容接口。
- **现代柔和极简视觉**：磨砂珍珠白悬浮工作台、深/浅色双主题无闪烁切换、桌面与移动端响应式适配。

## 本地开发

```bash
npm install
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000) 即可使用。

## Cloudflare Workers 发布

本项目已内置 `@opennextjs/cloudflare` 与 [wrangler.jsonc](./wrangler.jsonc) 配置：

```bash
# 本地构建 Cloudflare Worker 产物
npm run cf:build

# 一键部署到 Cloudflare Workers
npm run deploy
```

如需在 Cloudflare Workers 服务端配置默认大模型（用户不填 Key 也可直接用真实模型），在 Cloudflare 控制台或命令行设置环境变量 / Secret：

```bash
npx wrangler secret put LLM_API_KEY
# 可选变量（在 Workers Settings -> Variables 中配置）:
# LLM_BASE_URL=https://api.deepseek.com/v1
# LLM_MODEL=deepseek-chat
```

也可以在 Cloudflare Dashboard 的 **Workers & Pages → Connect to Git** 中直接关联本 GitHub 仓库，填写：
- **Build command**：`npm run cf:build`
- **Deploy command**：`npx opennextjs-cloudflare deploy`

实现每次 `git push` 自动重新构建上线。
