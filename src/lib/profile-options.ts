import type {
  BudgetTier,
  GoalType,
  PersonalProfile,
  RiskStyle,
  WeeklyHours,
} from "@/types/evaluation";

export const WEEKLY_HOURS_OPTIONS: Array<{
  value: WeeklyHours;
  label: string;
  shortLabel: string;
  desc: string;
}> = [
  {
    value: "under-5",
    label: "碎片时间（< 5 小时/周）",
    shortLabel: "< 5h/周",
    desc: "适合极简微工具或 48 小时速成项目",
  },
  {
    value: "5-15",
    label: "下班 / 周末兼职（5~15 小时/周）",
    shortLabel: "5~15h/周",
    desc: "经典独立开发者节奏，需严格控范围",
  },
  {
    value: "15-30",
    label: "强力推进（15~30 小时/周）",
    shortLabel: "15~30h/周",
    desc: "能持续打磨核心功能与内容冷启动",
  },
  {
    value: "full-time",
    label: "All-in 全职投入（30+ 小时/周）",
    shortLabel: "全职 30h+",
    desc: "可承接复杂产品迭代与高强度市场验证",
  },
];

export const SKILL_OPTIONS: string[] = [
  "AI 编程 / Vibe Coding",
  "全栈 / 后端开发",
  "前端 / UI 审美设计",
  "产品策划 / 交互",
  "自媒体 / 内容营销",
  "商业销售 / BD 谈判",
  "数据分析 / 增长运营",
  "零代码 / 纯创意起步",
];

export const RESOURCE_OPTIONS: string[] = [
  "自有自媒体 / 粉丝流量",
  "细分行业人脉 / 客户圈",
  "有开发或设计搭档",
  "可复用的私域社群",
  "纯单兵从零冷启动",
];

export const GOAL_OPTIONS: Array<{
  value: GoalType;
  label: string;
  shortLabel: string;
}> = [
  { value: "side-income", label: "尽快跑通副业变现，赚到第一笔真实收入", shortLabel: "副业变现" },
  { value: "long-term-brand", label: "打磨有复利壁垒的长期独立产品 / SaaS", shortLabel: "长期复利" },
  { value: "portfolio-skill", label: "实战练手 AI 产品力，沉淀个人代表作", shortLabel: "作品集练手" },
  { value: "fun-viral", label: "做出好玩惊艳的刷屏产品，先赢口碑传播", shortLabel: "好玩刷屏" },
];

export const RISK_STYLE_OPTIONS: Array<{
  value: RiskStyle;
  label: string;
  desc: string;
}> = [
  { value: "fast-safe", label: "小步快跑", desc: "1~2 周见反馈，避免长周期沉没成本" },
  { value: "balanced", label: "稳健务实", desc: "愿花 1~3 个月扎实验证打磨" },
  { value: "high-upside", label: "敢赌上限", desc: "愿承担高不确定性博取爆发增长" },
];

export const BUDGET_OPTIONS: Array<{
  value: BudgetTier;
  label: string;
  shortLabel: string;
}> = [
  { value: "lean", label: "极客省钱档（¥0 ~ ¥200/月）", shortLabel: "极客零预算" },
  { value: "moderate", label: "轻量投入档（¥200 ~ ¥2,000/月）", shortLabel: "轻量预算" },
  { value: "funded", label: "认真创业档（¥2,000+/月）", shortLabel: "充足预算" },
];

export const MBTI_ARCHETYPES: Record<string, string> = {
  INTJ: "战略架构师 · 善系统推演与深度打磨",
  INTP: "逻辑探索者 · 善技术破局，需防过度重构",
  ENTJ: "铁血指挥官 · 目标驱动、极强商业推进力",
  ENTP: "点子发明家 · 脑洞密集、需防三分钟热度",
  INFJ: "洞察理想家 · 懂深层痛点与审美表达",
  INFP: "灵感诗人 · 强情绪共鸣，忌枯燥硬推销",
  ENFJ: "社区凝聚者 · 善口碑运营与用户共创",
  ENFP: "创意造梦师 · 强传播感、需搭档稳住落地",
  ISTJ: "稳健执行者 · 交付靠谱，偏爱清晰确定路径",
  ISFJ: "细心守护者 · 善抠体验细节与长线服务",
  ESTJ: "高效操盘手 · 强执行纪律与商业落地",
  ESFJ: "贴心连接者 · 善圈层社群与口碑裂变",
  ISTP: "极客工匠 · 爱动手造轮子、快出原型",
  ISFP: "视觉美学派 · 对质感与交互有天然直觉",
  ESTP: "实战行动派 · 敢快速试错、擅长一线转化",
  ESFP: "舞台感染者 · 自带流量表现力与社交传播",
};

export const DEFAULT_PERSONAL_PROFILE: PersonalProfile = {
  enabled: true,
  weeklyHours: "5-15",
  mbti: "INTJ",
  skills: ["AI 编程 / Vibe Coding", "产品策划 / 交互"],
  resources: ["纯单兵从零冷启动"],
  goal: "side-income",
  riskStyle: "fast-safe",
  budget: "lean",
  extraNote: "",
};

export function formatProfileSummaryLine(profile: PersonalProfile): string {
  const hours =
    WEEKLY_HOURS_OPTIONS.find((o) => o.value === profile.weeklyHours)?.shortLabel ??
    profile.weeklyHours;
  const mbtiPart = profile.mbti === "unknown" ? "MBTI未填" : profile.mbti;
  const topSkills = profile.skills.slice(0, 2).join(" + ");
  return `${mbtiPart} · ${hours} · ${topSkills}`;
}

export function formatProfileForPrompt(profile: PersonalProfile): string {
  const hours =
    WEEKLY_HOURS_OPTIONS.find((o) => o.value === profile.weeklyHours)?.label ??
    profile.weeklyHours;
  const goal =
    GOAL_OPTIONS.find((o) => o.value === profile.goal)?.label ?? profile.goal;
  const risk =
    RISK_STYLE_OPTIONS.find((o) => o.value === profile.riskStyle)?.label ??
    profile.riskStyle;
  const budget =
    BUDGET_OPTIONS.find((o) => o.value === profile.budget)?.label ?? profile.budget;
  const mbtiDesc =
    profile.mbti === "unknown"
      ? "未指定"
      : `${profile.mbti}（${MBTI_ARCHETYPES[profile.mbti] ?? "独立创作者"}）`;

  return [
    `【每周可支配时间】${hours}`,
    `【MBTI 性格类型】${mbtiDesc}`,
    `【核心技能栈】${profile.skills.join("、")}`,
    `【现有资源杠杆】${profile.resources.length > 0 ? profile.resources.join("、") : "纯单兵起步"}`,
    `【核心项目目标】${goal}`,
    `【推进与风险偏好】${risk}`,
    `【可用月度预算】${budget}`,
    ...(profile.extraNote?.trim() ? [`【个人补充说明】${profile.extraNote.trim()}`] : []),
  ].join("\n");
}
