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

export const WeeklyHoursSchema = z.enum([
  "under-5",
  "5-15",
  "15-30",
  "full-time",
]);
export type WeeklyHours = z.infer<typeof WeeklyHoursSchema>;

export const GoalTypeSchema = z.enum([
  "side-income",
  "long-term-brand",
  "portfolio-skill",
  "fun-viral",
]);
export type GoalType = z.infer<typeof GoalTypeSchema>;

export const RiskStyleSchema = z.enum(["fast-safe", "balanced", "high-upside"]);
export type RiskStyle = z.infer<typeof RiskStyleSchema>;

export const BudgetTierSchema = z.enum(["lean", "moderate", "funded"]);
export type BudgetTier = z.infer<typeof BudgetTierSchema>;

export const AiWorkflowSchema = z.enum(["power-user", "intermediate", "beginner"]);
export type AiWorkflow = z.infer<typeof AiWorkflowSchema>;

export const TeamModeSchema = z.enum(["solo", "duo-trio", "team-delegate"]);
export type TeamMode = z.infer<typeof TeamModeSchema>;

export const ShippingExpSchema = z.enum(["shipped-before", "built-demos", "first-time"]);
export type ShippingExp = z.infer<typeof ShippingExpSchema>;

export const PersonalProfileSchema = z.object({
  enabled: z.boolean().default(true),
  weeklyHours: WeeklyHoursSchema,
  mbti: z
    .string()
    .trim()
    .regex(/^([EI][NS][TF][JP]|unknown)$/, "请选择有效的 MBTI 类型")
    .default("unknown"),
  skills: z.array(z.string().trim().min(1).max(32)).min(1).max(6),
  resources: z.array(z.string().trim().min(1).max(32)).max(5).default([]),
  goal: GoalTypeSchema,
  riskStyle: RiskStyleSchema,
  budget: BudgetTierSchema,
  aiWorkflow: AiWorkflowSchema.default("intermediate"),
  teamMode: TeamModeSchema.default("solo"),
  shippingExperience: ShippingExpSchema.default("built-demos"),
  extraNote: z.string().trim().max(120).optional().default(""),
});

export type PersonalProfile = z.infer<typeof PersonalProfileSchema>;

export const IdeaInputSchema = z.object({
  title: z.string().trim().max(80).default(""),
  description: z
    .string()
    .trim()
    .min(10, "请至少用 10 个字描述你的产品点子")
    .max(1500, "点子描述请控制在 1500 字以内"),
  targetAudience: z.string().trim().max(160).optional().default(""),
  monetization: z.string().trim().max(160).optional().default(""),
  stage: z.enum(["idea", "prototype", "launched"]).default("idea"),
  templateId: z.string().max(40).default("ai-tool"),
  templateName: z.string().max(60).default("AI 工具 / 独立产品"),
  dimensions: z.array(DimensionDefSchema).length(6, "必须正好包含 6 个评估维度"),
});

export type IdeaInput = z.infer<typeof IdeaInputSchema>;

export type ProviderId =
  | "deepseek"
  | "openai"
  | "gemini"
  | "siliconflow"
  | "openrouter"
  | "custom";

export const ModelConfigSchema = z.object({
  mode: z.enum(["server", "custom"]).default("server"),
  provider: z
    .enum(["deepseek", "openai", "gemini", "siliconflow", "openrouter", "custom"])
    .default("deepseek"),
  baseUrl: z.string().trim().max(300).optional().default(""),
  apiKey: z.string().trim().max(300).optional().default(""),
  model: z.string().trim().max(120).optional().default(""),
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

export const PersonalFitSubScoreSchema = z.object({
  key: z.enum(["time", "skills", "personality", "resources"]),
  label: z.string(),
  score: z.number().min(0).max(100),
  note: z.string(),
});

export const PersonalFitReportSchema = z.object({
  score: z.number().min(0).max(100),
  levelLabel: z.string(),
  verdict: z.string(),
  breakdown: z.array(PersonalFitSubScoreSchema).length(4),
  synergies: z.array(z.string()).min(2).max(4),
  frictionPoints: z.array(z.string()).min(2).max(4),
  tailoredAdvice: z.array(z.string()).min(2).max(4),
  profileSummary: z.string(),
});

export type PersonalFitReport = z.infer<typeof PersonalFitReportSchema>;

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
  personalFit: PersonalFitReportSchema.optional(),
  engine: z.object({
    mode: z.enum(["server", "custom"]),
    label: z.string(),
    model: z.string(),
  }),
  evaluatedAt: z.string(),
});

export type EvaluationReport = z.infer<typeof EvaluationReportSchema>;

export interface QuotaSnapshot {
  ipLimit: number;
  ipUsed: number;
  ipRemaining: number;
  globalExhausted: boolean;
  resetAt: string;
}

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
