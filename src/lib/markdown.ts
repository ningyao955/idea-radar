import type { EvaluationReport } from "@/types/evaluation";

export function formatReportAsMarkdown(report: EvaluationReport): string {
  const lines: string[] = [
    `# ${report.ideaTitle} — 六维雷达评估报告`,
    "",
    `- **评估模板**：${report.templateName}`,
    `- **综合评分**：**${report.overallScore} / 100**（${report.tier} 级 · ${report.tierLabel}）`,
    `- **一句话锐评**：${report.oneLiner}`,
    ...(report.personalFit
      ? [
          `- **个人适配度**：**${report.personalFit.score} / 100**（${report.personalFit.levelLabel} · 画像：${report.personalFit.profileSummary}）`,
        ]
      : []),
    `- **评估引擎**：${report.engine.label} (${report.engine.model})`,
    "",
    "## 综合判断",
    report.executiveSummary,
    "",
  ];

  if (report.personalFit) {
    lines.push(
      "## 个人适配度评估（Founder-Idea Fit）",
      "",
      `- **适配结论**：${report.personalFit.verdict}`,
      "",
      "| 适配维度 | 得分 | 诊断说明 |",
      "| --- | :---: | --- |",
      ...report.personalFit.breakdown.map(
        (b) => `| ${b.label} | **${b.score}** | ${b.note.replace(/\|/g, "｜")} |`,
      ),
      "",
      "### 你的天然优势加成",
      ...report.personalFit.synergies.map((s) => `- ${s}`),
      "",
      "### 潜在卡点与消耗预警",
      ...report.personalFit.frictionPoints.map((f) => `- ${f}`),
      "",
      "### 专属执行打法建议",
      ...report.personalFit.tailoredAdvice.map((a) => `- ${a}`),
      "",
    );
  }

  lines.push(
    "## 六维得分详情",
    "",
    "| 评估维度 | 得分 | 核心诊断 | 落地建议 |",
    "| --- | :---: | --- | --- |",
    ...report.dimensions.map(
      (d) =>
        `| ${d.name} | **${d.score}** | ${d.summary.replace(/\|/g, "｜")} | ${d.advice.replace(/\|/g, "｜")} |`,
    ),
    "",
    "## 分维度深度拆解",
    "",
    ...report.dimensions.flatMap((d) => [
      `### ${d.name}（${d.score} / 100）`,
      `- **核心诊断**：${d.summary}`,
      `- **优势亮点**：${d.strength}`,
      `- **潜在风险**：${d.risk}`,
      `- **改进建议**：${d.advice}`,
      "",
    ]),
    "## 核心亮点",
    ...report.highlights.map((h) => `- ${h}`),
    "",
    "## 关键风险预警",
    ...report.criticalRisks.map((r) => `- ${r}`),
    "",
    "## 72 小时 MVP 行动清单",
    ...report.actionPlan.map(
      (step) => `- **[${step.priority}] ${step.title}**（${step.timeframe}）：${step.detail}`,
    ),
    "",
    "## 差异化破局灵感",
    ...report.differentiationIdeas.map((idea) => `- ${idea}`),
  );

  return lines.join("\n");
}
