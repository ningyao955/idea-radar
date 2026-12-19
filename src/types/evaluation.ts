import { z } from "zod";

export const DimensionDefSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().trim().min(1, "维度名称不能为空").max(16, "维度名称不超过16字"),
  shortName: z.string().trim().min(1).max(8).optional(),
  description: z.string().trim().min(1, "评估说明不能为空").max(140),
  weight: z.number().min(0.5).max(2).default(1),
});

export type DimensionDef = z.infer<typeof DimensionDefSchema>;

export interface TemplatePreset {
  id: string;
  name: string;
  badge: string;
  tagline: string;
  dimensions: DimensionDef[];
}

export type IdeaStage = "idea" | "prototype" | "launched";

export const IdeaInputSchema = z.object({
  title: z.string().trim().max(80).default(""),
  description: z.string().trim().min(10, "请至少用 10 个字描述你的产品点子").max(4000),
  targetAudience: z.string().trim().max(200).optional().default(""),
  monetization: z.string().trim().max(200).optional().default(""),
  stage: z.enum(["idea", "prototype", "launched"]).default("idea"),
  templateId: z.string().default("ai-tool"),
  templateName: z.string().default("AI 工具 / 独立产品"),
  dimensions: z.array(DimensionDefSchema).length(6, "必须正好包含 6 个评估维度"),
});

export type IdeaInput = z.infer<typeof IdeaInputSchema>;

export type ProviderId =
  | "demo"
  | "deepseek"
  | "openai"
  | "gemini"
  | "siliconflow"
  | "openrouter"
  | "custom";

export const ModelConfigSchema = z.object({
  mode: z.enum(["demo", "server", "custom"]).default("demo"),
  provider: z
    .enum(["demo", "deepseek", "openai", "gemini", "siliconflow", "openrouter", "custom"])
    .default("demo"),
  baseUrl: z.string().trim().optional().default(""),
  apiKey: z.string().trim().optional().default(""),
  model: z.string().trim().optional().default(""),
});

export type ModelConfig = z.infer<typeof ModelConfigSchema>;

export interface ProviderPreset {
  id: ProviderId;
  name: string;
  description: string;
  baseUrl: string;
  defaultModel: string;
  placeholderKey: string;
}

export const DimensionScoreSchema = z.object({
  id: z.string(),
  name: z.string(),
  score: z.number().min(0).max(100),
  summary: z.string(),
  strength: z.string(),
  risk: z.string(),
  advice: z.string(),
});

export type DimensionScore = z.infer<typeof DimensionScoreSchema>;

export const ActionStepSchema = z.object({
  priority: z.enum(["P0", "P1", "P2"]),
  title: z.string(),
  detail: z.string(),
  timeframe: z.string(),
});

export type ActionStep = z.infer<typeof ActionStepSchema>;

export const EvaluationReportSchema = z.object({
  ideaTitle: z.string(),
  templateName: z.string(),
  overallScore: z.number().min(0).max(100),
  tier: z.enum(["S", "A", "B", "C"]),
  tierLabel: z.string(),
  oneLiner: z.string(),
  executiveSummary: z.string(),
  dimensions: z.array(DimensionScoreSchema).length(6),
  highlights: z.array(z.string()).min(2).max(4),
  criticalRisks: z.array(z.string()).min(2).max(4),
  actionPlan: z.array(ActionStepSchema).min(3).max(5),
  differentiationIdeas: z.array(z.string()).min(2).max(4),
  engine: z.object({
    mode: z.enum(["demo", "llm"]),
    label: z.string(),
    model: z.string(),
  }),
  evaluatedAt: z.string(),
});

export type EvaluationReport = z.infer<typeof EvaluationReportSchema>;

export interface ExampleIdea {
  id: string;
  tag: string;
  title: string;
  description: string;
  targetAudience: string;
  monetization: string;
  stage: IdeaStage;
  templateId: string;
}
