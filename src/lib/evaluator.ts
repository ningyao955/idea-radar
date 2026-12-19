import { z } from "zod";
import type {
  ActionStep,
  DimensionDef,
  DimensionScore,
  EvaluationReport,
  IdeaInput,
} from "@/types/evaluation";

const RawLlmOutputSchema = z.object({
  ideaTitle: z.string().min(1).max(100).optional(),
  oneLiner: z.string().min(4),
  executiveSummary: z.string().min(10),
  dimensions: z
    .array(
      z.object({
        id: z.string().optional(),
        name: z.string(),
        score: z.number().min(0).max(100),
        summary: z.string(),
        strength: z.string(),
        risk: z.string(),
        advice: z.string(),
      }),
    )
    .length(6),
  highlights: z.array(z.string()).min(1).max(5),
  criticalRisks: z.array(z.string()).min(1).max(5),
  actionPlan: z
    .array(
      z.object({
        priority: z.enum(["P0", "P1", "P2"]).catch("P1"),
        title: z.string(),
        detail: z.string(),
        timeframe: z.string().default("48 小时内"),
      }),
    )
    .min(2)
    .max(5),
  differentiationIdeas: z.array(z.string()).min(1).max(5),
});

export interface LlmRuntimeOptions {
  baseUrl: string;
  apiKey: string;
  model: string;
  providerLabel: string;
}

export function computeTier(overallScore: number): {
  tier: "S" | "A" | "B" | "C";
  tierLabel: string;
} {
  if (overallScore >= 85) {
    return { tier: "S", tierLabel: "强推立项 · 极具爆发潜力" };
  }
  if (overallScore >= 74) {
    return { tier: "A", tierLabel: "潜力突出 · 值得快速做 MVP" };
  }
  if (overallScore >= 60) {
    return { tier: "B", tierLabel: "有亮点 · 需先聚焦打磨短板" };
  }
  return { tier: "C", tierLabel: "风险较高 · 建议重构切入点" };
}

function computeWeightedScore(
  dimensions: DimensionScore[],
  defs: DimensionDef[],
): number {
  let weightedSum = 0;
  let totalWeight = 0;

  for (let i = 0; i < dimensions.length; i++) {
    const weight = defs[i]?.weight ?? 1;
    weightedSum += dimensions[i].score * weight;
    totalWeight += weight;
  }

  return Math.round(totalWeight > 0 ? weightedSum / totalWeight : 0);
}

function inferIdeaTitle(input: IdeaInput): string {
  if (input.title.trim().length > 0) {
    return input.title.trim();
  }
  const firstClause = input.description
    .trim()
    .split(/[。！？\n，,]/)[0]
    ?.trim();
  if (!firstClause) return "未命名 AI 产品点子";
  return firstClause.length > 24 ? `${firstClause.slice(0, 24)}…` : firstClause;
}

export function normalizeChatEndpoint(baseUrl: string): string {
  const cleaned = baseUrl.trim().replace(/\/+$/, "");
  if (cleaned.endsWith("/chat/completions")) {
    return cleaned;
  }
  return `${cleaned}/chat/completions`;
}

function extractJsonObject(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    return candidate.slice(firstBrace, lastBrace + 1);
  }
  return candidate;
}

const STAGE_LABEL_MAP: Record<IdeaInput["stage"], string> = {
  idea: "灵感构思阶段（尚未开发）",
  prototype: "原型验证阶段（Demo/内测中）",
  launched: "已上线迭代阶段",
};

export async function runLlmEvaluation(
  input: IdeaInput,
  options: LlmRuntimeOptions,
): Promise<EvaluationReport> {
  const endpoint = normalizeChatEndpoint(options.baseUrl);
  const ideaTitle = inferIdeaTitle(input);

  const systemPrompt = [
    "你是一位兼具顶级独立开发者实战经验与早期创投合伙人眼光的 AI 产品评审专家。",
    "你的任务是对用户的产品点子进行客观、犀利、可落地的六维评估，输出严格合法的 JSON 对象（不要输出任何 Markdown 解释文字）。",
    "",
    "评分原则：",
    "1. 严禁盲目夸奖或分数趋同！六个维度的分数必须有真实区分度（常见合理区间 42~92，特别优秀才给 88+，明显短板要敢于打 45~62）。",
    "2. 每个维度的诊断与建议必须紧扣用户的具体点子、目标用户、商业模式与所处阶段，拒绝空话套话。",
    "3. 行动清单要具体到可以直接执行的验证步骤（如访谈、着陆页测试、Prompt 基准集、单点 Demo 等）。",
    "4. 输出语言统一使用简体中文，表达精准凝练。",
  ].join("\n");

  const dimensionsSpec = input.dimensions
    .map(
      (d, idx) =>
        `${idx + 1}. id="${d.id}" | 维度名称="${d.name}" | 权重=${d.weight} | 评判标准="${d.description}"`,
    )
    .join("\n");

  const userPrompt = [
    `请基于以下「${input.templateName}」六维评估框架，评估这个产品点子：`,
    "",
    `【点子名称】${ideaTitle}`,
    `【详细描述】${input.description}`,
    `【目标用户】${input.targetAudience || "未明确指定（请一并评估人群聚焦度）"}`,
    `【变现设想】${input.monetization || "未明确指定（请一并评估商业化可行性并给建议）"}`,
    `【当前阶段】${STAGE_LABEL_MAP[input.stage]}`,
    "",
    "【必须严格按顺序评估的 6 个维度】",
    dimensionsSpec,
    "",
    "请严格返回如下 JSON 结构：",
    JSON.stringify(
      {
        ideaTitle: "凝练后的产品名称（16字以内）",
        oneLiner: "一句话犀利总评（20~40字，指出最大卖点或核心命门）",
        executiveSummary: "综合诊断总结（80~140字，说清当前是否值得做、胜负手在哪里）",
        dimensions: [
          {
            id: "对应传入的维度id",
            name: "对应传入的维度名称",
            score: 76,
            summary: "一句话核心诊断（25~45字）",
            strength: "该维度的核心优势（25~45字）",
            risk: "该维度的关键风险或盲区（25~45字）",
            advice: "具体可落地的优化动作（30~55字）",
          },
        ],
        highlights: ["亮点1", "亮点2", "亮点3"],
        criticalRisks: ["致命风险1", "关键风险2", "关键风险3"],
        actionPlan: [
          {
            priority: "P0",
            title: "具体行动标题",
            detail: "明确怎么执行以及验收标准",
            timeframe: "24 小时内",
          },
          {
            priority: "P1",
            title: "具体行动标题",
            detail: "明确怎么执行以及验收标准",
            timeframe: "72 小时内",
          },
          {
            priority: "P2",
            title: "具体行动标题",
            detail: "明确怎么执行以及验收标准",
            timeframe: "第 1 周内",
          },
        ],
        differentiationIdeas: ["差异化破局方向1", "差异化破局方向2", "差异化破局方向3"],
      },
      null,
      2,
    ),
  ].join("\n");

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (options.apiKey.trim()) {
    headers.Authorization = `Bearer ${options.apiKey.trim()}`;
  }

  const makeRequest = async (useJsonFormat: boolean) => {
    const body: Record<string, unknown> = {
      model: options.model,
      temperature: 0.45,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    };
    if (useJsonFormat) {
      body.response_format = { type: "json_object" };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 55_000);
    try {
      return await fetch(endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  };

  let response = await makeRequest(true);
  if (!response.ok && (response.status === 400 || response.status === 422)) {
    // Fallback for OpenAI-compatible endpoints that do not support response_format
    response = await makeRequest(false);
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    const snippet = errText.slice(0, 260);
    throw new Error(
      `大模型接口返回 ${response.status}：${snippet || response.statusText}`,
    );
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };

  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("大模型未返回有效的评估文本内容，请检查模型名称或配额。");
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(extractJsonObject(content));
  } catch {
    throw new Error("大模型返回内容不是合法 JSON，请重试或更换指令遵循更强的模型。");
  }

  const validated = RawLlmOutputSchema.parse(parsedJson);

  const normalizedDimensions: DimensionScore[] = input.dimensions.map((def, idx) => {
    const matched =
      validated.dimensions.find((d) => d.id === def.id || d.name === def.name) ??
      validated.dimensions[idx];
    return {
      id: def.id,
      name: def.name,
      score: Math.round(Math.min(100, Math.max(0, matched.score))),
      summary: matched.summary.trim(),
      strength: matched.strength.trim(),
      risk: matched.risk.trim(),
      advice: matched.advice.trim(),
    };
  });

  const overallScore = computeWeightedScore(normalizedDimensions, input.dimensions);
  const { tier, tierLabel } = computeTier(overallScore);

  return {
    ideaTitle: validated.ideaTitle?.trim() || ideaTitle,
    templateName: input.templateName,
    overallScore,
    tier,
    tierLabel,
    oneLiner: validated.oneLiner.trim(),
    executiveSummary: validated.executiveSummary.trim(),
    dimensions: normalizedDimensions,
    highlights: validated.highlights.slice(0, 4),
    criticalRisks: validated.criticalRisks.slice(0, 4),
    actionPlan: validated.actionPlan.slice(0, 4),
    differentiationIdeas: validated.differentiationIdeas.slice(0, 3),
    engine: {
      mode: "llm",
      label: options.providerLabel,
      model: options.model,
    },
    evaluatedAt: new Date().toISOString(),
  };
}

// ============================================================================
// Built-in Intelligent Heuristic Demo Evaluator (Works with zero API key)
// ============================================================================

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function clampScore(val: number): number {
  return Math.round(Math.min(93, Math.max(42, val)));
}

type DimensionCategory =
  | "pain"
  | "innovation"
  | "feasibility"
  | "monetization"
  | "distribution"
  | "moat"
  | "generic";

function classifyDimension(dim: DimensionDef): DimensionCategory {
  const primary = `${dim.id} ${dim.name}`.toLowerCase();
  const full = `${primary} ${dim.description}`.toLowerCase();

  // Check dimension id & name first so descriptive words don't cross-match
  for (const text of [primary, full]) {
    if (/壁垒|护城河|留存|粘性|生态|moat|retention|ecosystem|workflow-moat/.test(text)) {
      return "moat";
    }
    if (/商业|变现|付费|盈利|营收|定价|monet|willingness|profit|revenue|unit/.test(text)) {
      return "monetization";
    }
    if (/传播|获客|裂变|增长|渠道|推广|distrib|viral|growth/.test(text)) {
      return "distribution";
    }
    if (/技术|可行|交付|执行|周期|难度|落地|feasib|delivery|exec/.test(text)) {
      return "feasibility";
    }
    if (/痛点|刚需|紧迫|pmf|情绪|市场|规模|空间|需求|pain|urgency|market|tam|emotional/.test(text)) {
      return "pain";
    }
    if (/创新|差异|定位|优势|亮点|供给|innovation|diff|position|advantage|supply/.test(text)) {
      return "innovation";
    }
  }
  return "generic";
}

interface IdeaSignals {
  combinedText: string;
  hasSpecificAudience: boolean;
  hasMonetization: boolean;
  hasVisualOrShareHook: boolean;
  hasWorkflowIntegration: boolean;
  hasB2bSignal: boolean;
  hasHighTechComplexity: boolean;
  hasDataOrConsistencyMoat: boolean;
  detailRichness: number; // 0..1
  domainLabel: string;
}

function analyzeSignals(input: IdeaInput): IdeaSignals {
  const combinedText = `${input.title} ${input.description} ${input.targetAudience} ${input.monetization}`;
  const lower = combinedText.toLowerCase();

  const hasSpecificAudience =
    input.targetAudience.trim().length >= 4 ||
    /博主|开发者|程序员|工程师|团队|设计师|独立游戏|主播|运营|学生|年轻人|企业|老师|家长|电商|跨境/.test(
      combinedText,
    );

  const hasMonetization =
    input.monetization.trim().length >= 4 ||
    /会员|订阅|付费|收费|元\/月|\$|点数|充值|私有化|定制|pro|saas|按次|抽成|广告/.test(lower);

  const hasVisualOrShareHook =
    /卡片|海报|长图|小红书|即刻|朋友圈|推特|分享|周刊|电影感|图文|可视化|视频|雷达图|精灵|像素/.test(
      combinedText,
    );

  const hasWorkflowIntegration =
    /github|\bpr\b|工作流|插件|导出|一键|自动|批处理|批量|godot|unity|notion|飞书|微信|\bapi\b|模板|链接/.test(
      lower,
    );

  const hasB2bSignal =
    /团队|企业|b2b|saas|席位|研发|私有化|reviewer|tech lead|客服|销售|crm|erp/.test(lower);

  const hasHighTechComplexity =
    /一致|实时|视频生成|3d|多模态|语音|硬件|私有化|ast|依赖图|精灵表|8\s*方向|全自动/.test(lower);

  const hasDataOrConsistencyMoat =
    /记忆|沉淀|知识库|依赖图|历史|一致性|调色板|品牌模板|工作流|专属|社区|关系链/.test(
      combinedText,
    );

  const detailRichness = Math.min(1, input.description.trim().length / 180);

  let domainLabel = "AI 垂直应用";
  if (/github|代码|程序员|开发者|\bpr\b|\bapi\b|工程/.test(lower)) {
    domainLabel = "AI 开发者效率工具";
  } else if (/小红书|播客|图文|博主|文案|内容|周刊|日记|社交/.test(lower)) {
    domainLabel = "AI 内容与社交创作产品";
  } else if (/游戏|像素|精灵|立绘|美术|godot|unity/.test(lower)) {
    domainLabel = "AI 游戏与视觉资产工具";
  } else if (/电商|营销|客服|企业|团队|saas|报表/.test(lower)) {
    domainLabel = "AI 企业效率 SaaS";
  }

  return {
    combinedText,
    hasSpecificAudience,
    hasMonetization,
    hasVisualOrShareHook,
    hasWorkflowIntegration,
    hasB2bSignal,
    hasHighTechComplexity,
    hasDataOrConsistencyMoat,
    detailRichness,
    domainLabel,
  };
}

export function runDemoEvaluation(input: IdeaInput): EvaluationReport {
  const ideaTitle = inferIdeaTitle(input);
  const signals = analyzeSignals(input);
  const baseHash = hashString(`${ideaTitle}|${input.description}|${input.templateId}`);
  const stageBonus = input.stage === "launched" ? 6 : input.stage === "prototype" ? 3 : 0;

  const dimensions: DimensionScore[] = input.dimensions.map((dim, idx) => {
    const category = classifyDimension(dim);
    const jitter = ((hashString(`${baseHash}:${dim.id}:${idx}`) % 9) - 4); // -4..+4

    let score = 68 + jitter;
    let summary = "";
    let strength = "";
    let risk = "";
    let advice = "";

    switch (category) {
      case "pain": {
        score =
          64 +
          (signals.hasSpecificAudience ? 11 : -4) +
          (signals.hasWorkflowIntegration ? 8 : 0) +
          Math.round(signals.detailRichness * 7) +
          jitter;
        summary = signals.hasSpecificAudience
          ? `面向明确细分人群切入「${signals.domainLabel}」高频环节，痛点具象且有真实场景支撑。`
          : "产品方向具备一定价值感，但目标用户画像与最痛的使用触发时刻仍偏宽泛。";
        strength = signals.hasWorkflowIntegration
          ? "切入现有工作流的耗时环节，能显著缩短从原始输入到可用产出的路径。"
          : "抓住了 AI 创作者与效率用户普遍关注的提效或表达需求，具备切入基础。";
        risk = signals.hasSpecificAudience
          ? "需验证用户是「觉得很酷」还是「每周愿意反复打开」，警惕伪高频需求。"
          : "人群泛化会导致首屏价值传递不清，冷启动转化率偏低。";
        advice =
          "选定 1 个最痛的单一细分场景，找 10 位目标用户看真实操作流程，确认他们现在为了解决这个问题正在付多少时间或金钱成本。";
        break;
      }

      case "innovation": {
        score =
          66 +
          (signals.hasVisualOrShareHook ? 9 : 0) +
          (signals.hasWorkflowIntegration ? 7 : 0) +
          (signals.hasDataOrConsistencyMoat ? 6 : -3) +
          jitter;
        summary = signals.hasWorkflowIntegration
          ? "相比直接跟通用 ChatBot 对话，通过结构化输入与专属交付格式建立了清晰的体验差。"
          : "核心能力存在一定「套壳通用对话」观感，需要进一步把体验包装成不可替代的垂直界面。";
        strength = signals.hasVisualOrShareHook
          ? "交付物具备明确的结构化或视觉化形态，能一眼看出与纯文本大模型的区别。"
          : "点子本身聚焦在特定任务闭环，有机会在交互细节上做出比通用聊天更顺手的体验。";
        risk = "大模型原生能力更新极快，如果差异仅停留在单一 Prompt 技巧，很容易在 3~6 个月内被拉平。";
        advice =
          "把核心创新放在「专属交互界面 + 多步工作流编排 + 开箱即用的高审美交付模板」上，而不是只做单轮提示词包装。";
        break;
      }

      case "feasibility": {
        score =
          78 +
          stageBonus +
          (signals.hasHighTechComplexity ? -13 : 6) +
          (signals.hasWorkflowIntegration ? 2 : 0) +
          jitter;
        summary = signals.hasHighTechComplexity
          ? "点子想象力强，但在生成稳定性、一致性控制或工程集成上存在明显技术难点。"
          : "当前主流大模型与前端工程栈即可稳定支撑，1~2 周内完全能跑出可验证的 MVP。";
        strength =
          input.stage === "idea"
            ? "架构边界相对清晰，可借助现有大模型 API 快速验证核心效果，无需从零训练模型。"
            : "已有原型或上线基础，工程不确定性大幅降低，可专注效果调优与转化。";
        risk = signals.hasHighTechComplexity
          ? "AI 输出稳定性与边界 Case 容易拉低用户信任度，且多步推理可能带来较高延迟与 Token 成本。"
          : "MVP 容易因功能蔓延拖慢上线节奏，且需提前控制高峰期模型调用成本。";
        advice = signals.hasHighTechComplexity
          ? "先把最难的一致性/自动化步骤拆成「AI 预生成 + 轻量人工微调」半自动闭环，确保 80% 场景输出可控再追求全自动。"
          : "用 20 条真实样本建立离线评估基准集，先把单核心路径的成功率做到 85%+，坚决砍掉非必要周边功能。";
        break;
      }

      case "monetization": {
        score =
          58 +
          (signals.hasMonetization ? 15 : -6) +
          (signals.hasB2bSignal ? 9 : 0) +
          (signals.hasSpecificAudience ? 4 : 0) +
          jitter;
        summary = signals.hasMonetization
          ? "已初步规划收费模式与分层思路，但需进一步验证客单价与 AI 推理成本间的毛利空间。"
          : "目前尚未明确商业变现机制，需要警惕「用户叫好但无人掏钱」及免费调用烧穿算力成本。";
        strength = signals.hasB2bSignal
          ? "面向团队/效率场景具备明确 ROI 账本，更容易承接按席位或按年订阅的高客单价。"
          : "轻量化个人工具适合采用「免费体验 + 高频权益/导出解锁订阅」的经典 PLG 变现路径。";
        risk = "国内 C 端订阅续费率普遍承压，若一次性体验即满足需求，月度订阅留存会迅速下滑。";
        advice = signals.hasMonetization
          ? "在 MVP 阶段直接上线「免费额度 + 一次性点数包/早鸟买断」双方案做 AB 测试，观察用户更愿意为哪种方式付费。"
          : "补充清晰的价值阶梯：免费版只给核心预览，把高清导出、批量处理、自定义模板或团队协作设为明确付费墙。";
        break;
      }

      case "distribution": {
        score =
          60 +
          (signals.hasVisualOrShareHook ? 17 : 0) +
          (signals.hasSpecificAudience ? 6 : -3) +
          (signals.hasB2bSignal ? -4 : 3) +
          jitter;
        summary = signals.hasVisualOrShareHook
          ? "产出结果天然具备「晒图/分享」展示属性，非常契合小红书、即刻与 X 的自传播冷启动。"
          : "工具属性偏隐性，缺乏内置传播钩子，冷启动可能较依赖内容营销或精准社群投放。";
        strength = signals.hasVisualOrShareHook
          ? "每一次用户导出或分享成果都是一次免费产品广告，自带低成本裂变基因。"
          : "垂直赛道用户聚集在特定社群与垂类平台，精准触达种子用户的路径相对明确。";
        risk = "如果仅靠发帖引流而没有形成「使用 -> 展示 -> 带来新用户」循环，获客成本会持续攀升。";
        advice = signals.hasVisualOrShareHook
          ? "在导出产物底部设计克制且高级的品牌水印或公开结果链接，让「分享结果页」本身成为最佳落地页。"
          : "做 1 个无需登录即可体验的免费小工具/公开案例库，用来在即刻、小红书、GitHub 或 Product Hunt 持续吸流。";
        break;
      }

      case "moat": {
        score =
          54 +
          (signals.hasDataOrConsistencyMoat ? 15 : 0) +
          (signals.hasWorkflowIntegration ? 8 : 0) +
          (signals.hasB2bSignal ? 6 : 0) +
          stageBonus +
          jitter;
        summary = signals.hasDataOrConsistencyMoat
          ? "具备沉淀专属模板、历史偏好或上下文资产的潜力，随使用时长增加能逐步建立迁移成本。"
          : "当前壁垒偏薄，竞品或大厂在看到跑通后较容易在几周内复制相似功能。";
        strength = signals.hasWorkflowIntegration
          ? "深度衔接上下游工具与交付格式，能把单纯的 AI 生成转化为难以剥离的工作流节点。"
          : "先发速度与对细分圈层审美的精准理解，是独立产品早期最现实的窗口期护城河。";
        risk = "若模型厂商官方直接推出内置同类功能，仅靠界面封装的产品将面临直接挤压。";
        advice =
          "尽快沉淀「用户个人资产」（如专属风格库、历史项目记忆、私有配置或团队规范），让用户用得越久结果越懂他。";
        break;
      }

      default: {
        score = 67 + Math.round(signals.detailRichness * 10) + stageBonus + jitter;
        summary = `在「${dim.name}」这一自定义维度上表现均衡，已具备基本支撑，但仍有可量化的提升空间。`;
        strength = `与「${ideaTitle}」的整体定位相契合，能够作为差异化判断的重要观察锚点。`;
        risk = `目前描述中针对「${dim.name}」的具体量化指标较少，落地执行时容易被忽略。`;
        advice = `围绕「${dim.description}」设定 1 个可测量的首月验收指标，并在首个版本发布后重点复盘数据。`;
      }
    }

    return {
      id: dim.id,
      name: dim.name,
      score: clampScore(score),
      summary,
      strength,
      risk,
      advice,
    };
  });

  const overallScore = computeWeightedScore(dimensions, input.dimensions);
  const { tier, tierLabel } = computeTier(overallScore);

  const sortedByScore = [...dimensions].sort((a, b) => b.score - a.score);
  const strongest = sortedByScore[0];
  const secondStrongest = sortedByScore[1];
  const weakest = sortedByScore[sortedByScore.length - 1];
  const secondWeakest = sortedByScore[sortedByScore.length - 2];

  const oneLiner = `「${ideaTitle}」在${strongest.name}（${strongest.score}分）上锋芒突出，但能否跑通的关键命门在于尽早补齐${weakest.name}（${weakest.score}分）。`;

  const executiveSummary = `整体来看，这是一个切入「${signals.domainLabel}」赛道的${
    overallScore >= 75 ? "高潜力" : "具备验证价值的"
  }产品点子，综合得分 ${overallScore} 分（${tier} 级）。亮点集中在「${strongest.name}」与「${secondStrongest.name}」，说明方向具备真实吸引力；但「${weakest.name}」与「${secondWeakest.name}」是现阶段最明显的短板。建议采用小步快跑的 MVP 策略，先用最小闭环验证核心付费/留存假设，再逐步加厚工作流护城河。`;

  const highlights: string[] = [
    `核心长板明确：「${strongest.name}」拿到 ${strongest.score} 分，${strongest.strength}`,
    `次优优势支撑：「${secondStrongest.name}」拿到 ${secondStrongest.score} 分，为早期冷启动提供抓手。`,
    signals.hasWorkflowIntegration
      ? "并非简单套壳问答，而是切入了真实生产/交付工作流，用户体验差异化清晰。"
      : "产品概念清晰易懂，普通用户一眼就能理解核心价值主张，教育成本低。",
  ];

  const criticalRisks: string[] = [
    `首要短板风险：「${weakest.name}」仅 ${weakest.score} 分 — ${weakest.risk}`,
    `次级瓶颈预警：「${secondWeakest.name}」(${secondWeakest.score} 分) — ${secondWeakest.risk}`,
    "需警惕上线前过度打磨次要功能，导致核心需求未经真实用户付费检验就消耗大量开发时间。",
  ];

  const actionPlan: ActionStep[] = [
    {
      priority: "P0",
      title: `针对「${weakest.name}」设计最小验证实验`,
      detail: weakest.advice,
      timeframe: "24 小时内",
    },
    {
      priority: "P1",
      title: "制作单核心路径可演示原型 + 3 份真实样例",
      detail: `围绕「${ideaTitle}」只保留最核心的输入到输出闭环，做出 3 组高质量真实生成案例，发到目标用户常驻社群收集直接反馈。`,
      timeframe: "72 小时内",
    },
    {
      priority: "P2",
      title: "上线早鸟定价页验证真实付费意愿",
      detail: signals.hasMonetization
        ? `用你设想的变现方式（${input.monetization || "会员/点数包"}）搭一个极简落地页，测试至少 50 位精准访客的预约或预付费点击率。`
        : "明确免费体验边界与 Pro 付费点，在落地页加入早鸟权益预订按钮，用真实点击数据而非口头好评判断是否立项。",
      timeframe: "第 1 周内",
    },
  ];

  const differentiationIdeas: string[] = [
    `深挖「${strongest.name}」做极致单点：把用户最爽的那一步做到 10 倍快、开箱即用，宁可小而锋利，不做大而平庸。`,
    "加入「可复用的个人风格/偏好记忆」：让第 5 次使用比第 1 次更贴合用户习惯，自然拉开与通用大模型的粘性差距。",
    "把结果产物做成「自带口碑的社交名片」：设计高质感可分享结果页或模板市场，让老用户的每一次分享都在帮你拉新。",
  ];

  return {
    ideaTitle,
    templateName: input.templateName,
    overallScore,
    tier,
    tierLabel,
    oneLiner,
    executiveSummary,
    dimensions,
    highlights,
    criticalRisks,
    actionPlan,
    differentiationIdeas,
    engine: {
      mode: "demo",
      label: "内置智能演示引擎",
      model: "heuristic-v1（无 Key 体验版）",
    },
    evaluatedAt: new Date().toISOString(),
  };
}
