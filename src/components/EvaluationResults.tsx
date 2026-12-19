"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  Compass,
  Copy,
  Lightbulb,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { RadarChart } from "@/components/RadarChart";
import { formatReportAsMarkdown } from "@/lib/markdown";
import type { EvaluationReport } from "@/types/evaluation";

interface EvaluationResultsProps {
  report: EvaluationReport;
  onReEvaluate: () => void;
  onOpenSettings: () => void;
  isEvaluating: boolean;
}

// Delicate pastel semantic surfaces matching the reference UI's tactile pastel cards
const PASTEL_CARD_THEMES = [
  {
    bg: "bg-[#F3F0FF]/85 dark:bg-[#2A2542]/55",
    ring: "ring-[#7C6CF6]/40",
    dot: "bg-[#7C6CF6]",
    bar: "bg-[#7C6CF6]",
    tagText: "text-[#5847D6] dark:text-[#B8AEFF]",
  },
  {
    bg: "bg-[#EDF6FF]/90 dark:bg-[#1B2C42]/55",
    ring: "ring-[#5B8CFF]/40",
    dot: "bg-[#5B8CFF]",
    bar: "bg-[#5B8CFF]",
    tagText: "text-[#2B62D9] dark:text-[#8FB8FF]",
  },
  {
    bg: "bg-[#ECFBF2]/85 dark:bg-[#183329]/55",
    ring: "ring-emerald-400/45",
    dot: "bg-emerald-500",
    bar: "bg-emerald-500",
    tagText: "text-emerald-700 dark:text-emerald-300",
  },
  {
    bg: "bg-[#FFF6E8]/90 dark:bg-[#382B1B]/55",
    ring: "ring-amber-400/45",
    dot: "bg-amber-500",
    bar: "bg-amber-500",
    tagText: "text-amber-700 dark:text-amber-300",
  },
  {
    bg: "bg-[#EFF2FF]/90 dark:bg-[#222846]/55",
    ring: "ring-indigo-400/45",
    dot: "bg-indigo-500",
    bar: "bg-indigo-500",
    tagText: "text-indigo-700 dark:text-indigo-300",
  },
  {
    bg: "bg-[#FFF0F4]/90 dark:bg-[#3B212A]/55",
    ring: "ring-rose-400/45",
    dot: "bg-rose-500",
    bar: "bg-rose-500",
    tagText: "text-rose-700 dark:text-rose-300",
  },
];

function scoreStatusLabel(score: number): string {
  if (score >= 82) return "核心长板";
  if (score >= 70) return "达标稳健";
  if (score >= 58) return "亟待加强";
  return "关键短板";
}

export function EvaluationResults({
  report,
  onReEvaluate,
  onOpenSettings,
  isEvaluating,
}: EvaluationResultsProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [showBaseline, setShowBaseline] = useState(true);
  const [copied, setCopied] = useState(false);

  const radarItems = useMemo(
    () =>
      report.dimensions.map((d) => ({
        id: d.id,
        name: d.name,
        score: d.score,
      })),
    [report.dimensions],
  );

  const { strongest, weakest } = useMemo(() => {
    let maxDim = report.dimensions[0];
    let minDim = report.dimensions[0];
    for (const d of report.dimensions) {
      if (d.score > maxDim.score) maxDim = d;
      if (d.score < minDim.score) minDim = d;
    }
    return { strongest: maxDim, weakest: minDim };
  }, [report.dimensions]);

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(formatReportAsMarkdown(report));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored silently
    }
  };

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Top Report Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] border border-slate-200/75 bg-white/90 px-5 py-3.5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:border-white/[0.08] dark:bg-[#161922]/90">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-base font-semibold tracking-tight text-slate-900 dark:text-white">
              {report.ideaTitle}
            </h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-white/[0.08] dark:text-slate-300">
              {report.templateName}
            </span>
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1 rounded-full bg-[#EDF4FF] px-2.5 py-0.5 text-[11px] font-medium text-[#3D6BE3] transition hover:bg-[#DFEBFD] dark:bg-[#5B8CFF]/15 dark:text-[#8FB5FF]"
              title="点击切换大模型"
            >
              <Sparkles className="h-3 w-3" />
              {report.engine.label}
            </button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {report.oneLiner}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/85 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50 dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-200 dark:hover:bg-white/[0.09]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-500" />
                已复制报告
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                复制 Markdown
              </>
            )}
          </button>

          <button
            type="button"
            disabled={isEvaluating}
            onClick={onReEvaluate}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#14161A] px-3.5 py-1.5 text-xs font-medium text-white shadow-xs transition hover:bg-[#232730] disabled:opacity-50 dark:bg-white dark:text-[#14161A] dark:hover:bg-slate-100"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isEvaluating ? "animate-spin" : ""}`} />
            重新评估
          </button>
        </div>
      </div>

      {/* Main Radar + Inspector Bento Row */}
      <div className="grid gap-5 xl:grid-cols-12">
        {/* Radar Visualization Surface */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-[24px] border border-slate-200/75 bg-white p-5 shadow-[0_4px_24px_-8px_rgba(15,23,42,0.06)] xl:col-span-7 dark:border-white/[0.08] dark:bg-[#161922]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-medium tracking-wide text-slate-400 uppercase dark:text-slate-500">
                Six-Axis Radar
              </span>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                六维能力分布图
              </h3>
            </div>

            <button
              type="button"
              onClick={() => setShowBaseline((v) => !v)}
              className={
                showBaseline
                  ? "inline-flex items-center gap-1.5 rounded-full bg-[#14161A] px-3 py-1 text-[11px] font-medium text-white transition dark:bg-white dark:text-[#14161A]"
                  : "inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50 px-3 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-100 dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300"
              }
            >
              <span className="inline-block h-1.5 w-1.5 rounded-full border border-current border-dashed" />
              70 分健康基准线
            </button>
          </div>

          <div className="my-1 flex flex-1 items-center justify-center">
            <RadarChart
              items={radarItems}
              activeIndex={activeIndex}
              onSelectIndex={setActiveIndex}
              showBaseline={showBaseline}
            />
          </div>

          {/* Strongest vs Bottleneck micro summary footer */}
          <div className="grid gap-2.5 pt-2 sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-2xl bg-[#ECFBF2]/85 px-3.5 py-2.5 dark:bg-emerald-500/10">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <div className="text-[10px] font-medium text-emerald-700/80 dark:text-emerald-300/80">
                    最强优势项
                  </div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-white">
                    {strongest.name}
                  </div>
                </div>
              </div>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-emerald-600 tabular-nums shadow-2xs dark:bg-[#161922] dark:text-emerald-400">
                {strongest.score}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-2xl bg-[#FFF0F4]/90 px-3.5 py-2.5 dark:bg-rose-500/10">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                <div>
                  <div className="text-[10px] font-medium text-rose-700/80 dark:text-rose-300/80">
                    优先补齐短板
                  </div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-white">
                    {weakest.name}
                  </div>
                </div>
              </div>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-rose-600 tabular-nums shadow-2xs dark:bg-[#161922] dark:text-rose-400">
                {weakest.score}
              </span>
            </div>
          </div>
        </div>

        {/* Right Inspector Column (Score + Meters + Summary) */}
        <div className="flex flex-col justify-between gap-4 rounded-[24px] border border-slate-200/75 bg-[#F8F9FB]/90 p-5 shadow-[0_4px_24px_-8px_rgba(15,23,42,0.05)] xl:col-span-5 dark:border-white/[0.08] dark:bg-[#161922]/90">
          {/* Score Hero Block */}
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[11px] font-medium tracking-wide text-slate-400 uppercase dark:text-slate-500">
                  Composite Verdict
                </span>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="text-4xl font-bold tracking-tight text-slate-950 tabular-nums dark:text-white">
                    {report.overallScore}
                  </span>
                  <span className="text-sm font-medium text-slate-400 tabular-nums">
                    / 100
                  </span>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#14161A] px-3 py-1.5 text-xs font-semibold text-white shadow-xs dark:bg-white dark:text-[#14161A]">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#5B8CFF] text-[10px] font-bold text-white">
                  {report.tier}
                </span>
                {report.tierLabel.split("·")[0].trim()}
              </span>
            </div>

            {/* Sleek tactile segmented bar (inspired by Kintsugi Info panel) */}
            <div className="space-y-1.5">
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/[0.08]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#5B8CFF] via-[#6F7DF8] to-[#7C6CF6] transition-all duration-700 ease-out"
                  style={{ width: `${report.overallScore}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>{report.tierLabel}</span>
                <span className="tabular-nums">加权总分</span>
              </div>
            </div>

            <p className="rounded-2xl border border-slate-200/70 bg-white/90 p-3.5 text-xs leading-relaxed text-slate-600 dark:border-white/[0.06] dark:bg-white/[0.03] dark:text-slate-300">
              {report.executiveSummary}
            </p>
          </div>

          {/* 6-Axis Interactive Meter List */}
          <div className="space-y-2.5 border-t border-slate-200/70 pt-4 dark:border-white/[0.08]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                维度得分速览
              </span>
              <span className="text-[11px] text-slate-400 dark:text-slate-500">
                悬停联动雷达图
              </span>
            </div>

            <div className="space-y-2">
              {report.dimensions.map((dim, idx) => {
                const theme = PASTEL_CARD_THEMES[idx % PASTEL_CARD_THEMES.length];
                const isActive = activeIndex === idx;
                return (
                  <button
                    key={dim.id}
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onMouseLeave={() => setActiveIndex(null)}
                    onClick={() => setActiveIndex(isActive ? null : idx)}
                    className={`w-full rounded-xl px-2.5 py-1.5 text-left transition ${
                      isActive
                        ? "bg-white shadow-xs ring-1 ring-slate-200/90 dark:bg-white/[0.07] dark:ring-white/15"
                        : "hover:bg-white/70 dark:hover:bg-white/[0.04]"
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-200">
                        <span className={`h-2 w-2 rounded-full ${theme.dot}`} />
                        {dim.name}
                      </span>
                      <span className="font-semibold text-slate-900 tabular-nums dark:text-white">
                        {dim.score}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/75 dark:bg-white/[0.08]">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${theme.bar}`}
                        style={{ width: `${dim.score}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Per-Dimension Deep Diagnosis Pastel Bento Cards */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              分维度深度诊断与改进建议
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              点击或悬停卡片可与上方六维雷达图实时联动聚焦
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {report.dimensions.map((dim, idx) => {
            const theme = PASTEL_CARD_THEMES[idx % PASTEL_CARD_THEMES.length];
            const isActive = activeIndex === idx;
            return (
              <div
                key={dim.id}
                onMouseEnter={() => setActiveIndex(idx)}
                onMouseLeave={() => setActiveIndex(null)}
                onClick={() => setActiveIndex(isActive ? null : idx)}
                className={`group cursor-pointer rounded-[22px] border border-black/[0.04] p-4 transition-all duration-200 dark:border-white/[0.07] ${theme.bg} ${
                  isActive
                    ? `-translate-y-0.5 shadow-md ring-2 ${theme.ring}`
                    : "hover:-translate-y-0.5 hover:shadow-sm"
                }`}
              >
                {/* Card Header with raised pure white score pill */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${theme.dot}`} />
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {dim.name}
                    </h4>
                    <span className={`text-[11px] font-medium ${theme.tagText}`}>
                      {scoreStatusLabel(dim.score)}
                    </span>
                  </div>

                  <span className="inline-flex items-center rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-slate-900 tabular-nums shadow-[0_1px_4px_rgba(15,23,42,0.06)] dark:bg-[#161922] dark:text-white">
                    {dim.score} 分
                  </span>
                </div>

                {/* Core Diagnosis */}
                <p className="mt-2.5 text-[13px] leading-relaxed font-medium text-slate-800 dark:text-slate-100">
                  {dim.summary}
                </p>

                {/* Strength & Risk */}
                <div className="mt-3 space-y-1.5 text-xs leading-relaxed">
                  <div className="flex items-start gap-2 text-slate-600 dark:text-slate-300">
                    <span className="mt-0.5 shrink-0 rounded-md bg-white/85 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                      优势
                    </span>
                    <span>{dim.strength}</span>
                  </div>
                  <div className="flex items-start gap-2 text-slate-600 dark:text-slate-300">
                    <span className="mt-0.5 shrink-0 rounded-md bg-white/85 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                      风险
                    </span>
                    <span>{dim.risk}</span>
                  </div>
                </div>

                {/* Concrete Actionable Advice Pill Surface */}
                <div className="mt-3.5 rounded-2xl bg-white/85 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700 shadow-[0_1px_3px_rgba(15,23,42,0.04)] dark:bg-[#141720]/85 dark:text-slate-200">
                  <span className="mr-1.5 font-semibold text-[#4772E8] dark:text-[#86ADFF]">
                    建议动作 →
                  </span>
                  {dim.advice}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom Roadmap + Risks + Differentiation Bento */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* 72h MVP Action Plan */}
        <div className="rounded-[24px] border border-slate-200/75 bg-white p-5 shadow-[0_4px_24px_-8px_rgba(15,23,42,0.05)] lg:col-span-7 dark:border-white/[0.08] dark:bg-[#161922]">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#14161A] text-white dark:bg-white dark:text-[#14161A]">
                <Compass className="h-3.5 w-3.5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  72 小时 MVP 验证行动清单
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  按投入产出比排序，优先验证风险最高的关键假设
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {report.actionPlan.map((step, i) => (
              <div
                key={`${step.priority}-${i}`}
                className="rounded-2xl border border-slate-200/70 bg-[#F8F9FB]/85 p-3.5 transition hover:bg-white dark:border-white/[0.06] dark:bg-white/[0.03] dark:hover:bg-white/[0.05]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={
                        step.priority === "P0"
                          ? "rounded-full bg-[#14161A] px-2.5 py-0.5 text-[11px] font-semibold text-white dark:bg-white dark:text-[#14161A]"
                          : step.priority === "P1"
                            ? "rounded-full bg-[#5B8CFF] px-2.5 py-0.5 text-[11px] font-semibold text-white"
                            : "rounded-full bg-slate-200/90 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-white/10 dark:text-slate-300"
                      }
                    >
                      {step.priority}
                    </span>
                    <h4 className="text-xs font-semibold text-slate-900 dark:text-white">
                      {step.title}
                    </h4>
                  </div>

                  <span className="keycap rounded-lg border border-slate-200/90 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-500 dark:border-white/10 dark:bg-[#1C202B] dark:text-slate-300">
                    {step.timeframe}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {step.detail}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Highlights, Risks & Differentiation Angles */}
        <div className="flex flex-col gap-4 lg:col-span-5">
          {/* Critical Risks */}
          <div className="rounded-[24px] border border-slate-200/75 bg-white p-5 shadow-[0_4px_24px_-8px_rgba(15,23,42,0.05)] dark:border-white/[0.08] dark:bg-[#161922]">
            <div className="mb-3 flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-rose-500" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                关键风险与核心亮点
              </h3>
            </div>

            <div className="space-y-2">
              {report.highlights.slice(0, 2).map((h, i) => (
                <div
                  key={`hl-${i}`}
                  className="flex items-start gap-2 rounded-xl bg-[#ECFBF2]/80 px-3 py-2 text-xs leading-relaxed text-slate-700 dark:bg-emerald-500/10 dark:text-slate-200"
                >
                  <span className="mt-0.5 shrink-0 font-bold text-emerald-600 dark:text-emerald-400">
                    +
                  </span>
                  <span>{h}</span>
                </div>
              ))}
              {report.criticalRisks.slice(0, 2).map((r, i) => (
                <div
                  key={`rk-${i}`}
                  className="flex items-start gap-2 rounded-xl bg-[#FFF0F4]/85 px-3 py-2 text-xs leading-relaxed text-slate-700 dark:bg-rose-500/10 dark:text-slate-200"
                >
                  <span className="mt-0.5 shrink-0 font-bold text-rose-600 dark:text-rose-400">
                    !
                  </span>
                  <span>{r}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Differentiation Angles */}
          <div className="flex-1 rounded-[24px] border border-slate-200/75 bg-gradient-to-br from-[#F4F7FF] via-white to-[#F7F4FF] p-5 shadow-[0_4px_24px_-8px_rgba(15,23,42,0.05)] dark:border-white/[0.08] dark:from-[#1B2236] dark:via-[#161922] dark:to-[#211C33]">
            <div className="mb-3 flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-[#5B8CFF]" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                差异化破局灵感
              </h3>
            </div>
            <ul className="space-y-2.5">
              {report.differentiationIdeas.map((idea, i) => (
                <li
                  key={`diff-${i}`}
                  className="flex items-start gap-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300"
                >
                  <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5B8CFF]" />
                  <span>{idea}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
