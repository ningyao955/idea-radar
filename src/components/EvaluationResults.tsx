"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  Compass,
  Copy,
  Cpu,
  Flame,
  Lightbulb,
  PenLine,
  RefreshCw,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  UserCheck,
} from "lucide-react";
import { RadarChart } from "@/components/RadarChart";
import { formatReportAsMarkdown } from "@/lib/markdown";
import type { EvaluationReport } from "@/types/evaluation";

interface EvaluationResultsProps {
  report: EvaluationReport;
  onReEvaluate: () => void;
  onOpenSettings: () => void;
  onOpenDimensions: () => void;
  onOpenProfile: () => void;
  onToggleComposer: () => void;
  isEvaluating: boolean;
}

const PASTEL_CARD_THEMES = [
  {
    glass: "glass-pastel-violet",
    ring: "ring-[#7C6CF6]/35",
    dot: "bg-[#7C6CF6]",
    bar: "bg-gradient-to-r from-[#7C6CF6] to-[#9B8CFF]",
    tagText: "text-[#5847D6] dark:text-[#C4BCFF]",
  },
  {
    glass: "glass-pastel-sky",
    ring: "ring-[#5B8CFF]/35",
    dot: "bg-[#5B8CFF]",
    bar: "bg-gradient-to-r from-[#5B8CFF] to-[#79B4FF]",
    tagText: "text-[#2B62D9] dark:text-[#96BEFF]",
  },
  {
    glass: "glass-pastel-mint",
    ring: "ring-emerald-400/40",
    dot: "bg-emerald-500",
    bar: "bg-gradient-to-r from-emerald-500 to-teal-400",
    tagText: "text-emerald-700 dark:text-emerald-300",
  },
  {
    glass: "glass-pastel-peach",
    ring: "ring-amber-400/40",
    dot: "bg-amber-500",
    bar: "bg-gradient-to-r from-amber-500 to-orange-400",
    tagText: "text-amber-700 dark:text-amber-300",
  },
  {
    glass: "glass-pastel-iris",
    ring: "ring-indigo-400/40",
    dot: "bg-indigo-500",
    bar: "bg-gradient-to-r from-indigo-500 to-violet-400",
    tagText: "text-indigo-700 dark:text-indigo-300",
  },
  {
    glass: "glass-pastel-rose",
    ring: "ring-rose-400/40",
    dot: "bg-rose-500",
    bar: "bg-gradient-to-r from-rose-500 to-pink-400",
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
  onOpenDimensions,
  onOpenProfile,
  onToggleComposer,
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
      // Ignore clipboard failures
    }
  };

  return (
    <div className="space-y-5 pb-16 animate-fade-up">
      {/* Top Frosted Summary Strip */}
      <div className="glass-panel relative overflow-hidden rounded-[24px] px-5 py-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -right-12 h-36 w-52 rounded-full bg-gradient-to-br from-[#6B8AFF]/22 via-[#7C6CF6]/14 to-transparent blur-2xl"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-base font-semibold tracking-tight text-slate-900 dark:text-white">
                {report.ideaTitle}
              </h2>
              <span className="glass-pill rounded-full px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                {report.templateName}
              </span>
              <button
                type="button"
                onClick={onOpenSettings}
                className="inline-flex items-center gap-1 rounded-full bg-[#5B8CFF]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#3563DE] transition hover:bg-[#5B8CFF]/20 dark:bg-[#5B8CFF]/20 dark:text-[#96BEFF]"
                title="点击查看或切换大模型"
              >
                <Sparkles className="h-3 w-3" />
                {report.engine.label}
              </button>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {report.oneLiner}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-slate-700 transition dark:text-slate-200"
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
              className="ink-pill-cta inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isEvaluating ? "animate-spin" : ""}`} />
              重新评估
            </button>
          </div>
        </div>
      </div>

      {/* Main Radar + Inspector Bento Row */}
      <div className="grid gap-5 xl:grid-cols-12">
        {/* Radar Frosted Glass Surface */}
        <div className="glass-panel relative flex flex-col justify-between overflow-hidden rounded-[26px] p-5 xl:col-span-7">
          {/* Soft prism light leak inspired by Image 6 */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-14 h-56 w-56 rounded-full bg-gradient-to-br from-[#6EA2FF]/26 via-[#7C6CF6]/18 to-transparent blur-3xl"
          />

          <div className="relative flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[10.5px] font-medium tracking-wider text-slate-400 uppercase dark:text-slate-500">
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
                  ? "ink-pill-cta inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium"
                  : "glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300"
              }
            >
              <span className="inline-block h-1.5 w-1.5 rounded-full border border-current border-dashed" />
              70 分健康基准线
            </button>
          </div>

          <div className="relative my-1 flex flex-1 items-center justify-center">
            <RadarChart
              items={radarItems}
              activeIndex={activeIndex}
              onSelectIndex={setActiveIndex}
              showBaseline={showBaseline}
            />
          </div>

          {/* Strongest vs Bottleneck frosted pastel chips */}
          <div className="relative grid gap-3 pt-2 sm:grid-cols-2">
            <div className="glass-pastel-mint flex items-center justify-between rounded-2xl px-3.5 py-2.5">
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
              <span className="glass-pill rounded-full px-2.5 py-0.5 text-xs font-bold text-emerald-600 tabular-nums dark:text-emerald-300">
                {strongest.score}
              </span>
            </div>

            <div className="glass-pastel-rose flex items-center justify-between rounded-2xl px-3.5 py-2.5">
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
              <span className="glass-pill rounded-full px-2.5 py-0.5 text-xs font-bold text-rose-600 tabular-nums dark:text-rose-300">
                {weakest.score}
              </span>
            </div>
          </div>
        </div>

        {/* Right Frosted Inspector Column (Kintsugi Info Panel aesthetic) */}
        <div className="glass-panel relative flex flex-col justify-between gap-4 overflow-hidden rounded-[26px] p-5 xl:col-span-5">
          <div className="space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10.5px] font-medium tracking-wider text-slate-400 uppercase dark:text-slate-500">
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

              <span className="ink-pill-cta inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#5B8CFF] text-[10px] font-bold text-white">
                  {report.tier}
                </span>
                {report.tierLabel.split("·")[0].trim()}
              </span>
            </div>

            {/* Soft luminous progress bar */}
            <div className="space-y-1.5">
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900/[0.06] dark:bg-white/[0.08]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#5B8CFF] via-[#6F7DF8] to-[#8C74FF] transition-all duration-700 ease-out"
                  style={{ width: `${report.overallScore}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>{report.tierLabel}</span>
                <span className="tabular-nums">加权总分</span>
              </div>
            </div>

            <p className="glass-card-soft rounded-2xl p-3.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {report.executiveSummary}
            </p>
          </div>

          <div className="glass-divider h-px w-full" />

          {/* 6-Axis Interactive Meter List */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                维度得分速览
              </span>
              <span className="text-[11px] text-slate-400 dark:text-slate-500">
                悬停联动雷达图
              </span>
            </div>

            <div className="space-y-1.5">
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
                    className={`w-full rounded-2xl px-3 py-1.5 text-left transition ${
                      isActive
                        ? "glass-pill"
                        : "hover:bg-white/55 dark:hover:bg-white/[0.05]"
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
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-900/[0.06] dark:bg-white/[0.08]">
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

      {/* Founder-Idea Fit Personal Compatibility Panel */}
      {report.personalFit ? (
        <section className="glass-panel relative overflow-hidden rounded-[26px] p-5 sm:p-6">
          {/* Soft iris-emerald prism glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 right-8 h-56 w-72 rounded-full bg-gradient-to-br from-[#7C6CF6]/22 via-[#5B8CFF]/18 to-emerald-300/16 blur-3xl"
          />

          <div className="relative space-y-5">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="periwinkle-card flex h-9 w-9 items-center justify-center rounded-2xl text-white">
                  <UserCheck className="h-4.5 w-4.5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10.5px] font-medium tracking-wider text-slate-400 uppercase dark:text-slate-500">
                      Founder-Idea Fit
                    </span>
                    <span className="glass-pill rounded-full px-2.5 py-0.5 text-[10.5px] font-medium text-slate-600 dark:text-slate-300">
                      {report.personalFit.profileSummary}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    个人适配度诊断（这个点子多适合现在的你）
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenProfile}
                className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-slate-700 transition dark:text-slate-200"
              >
                <UserCheck className="h-3.5 w-3.5 text-[#5B8CFF]" />
                调整个人画像
              </button>
            </div>

            {/* Score Ring + 4-Axis Breakdown */}
            <div className="grid gap-5 lg:grid-cols-12">
              <div className="glass-card-soft flex flex-col justify-between gap-4 rounded-[22px] p-4.5 lg:col-span-5">
                <div className="flex items-center gap-4">
                  {/* Circular Glass Gauge */}
                  <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
                    <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96">
                      <defs>
                        <linearGradient id="fitRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#5B8CFF" />
                          <stop offset="100%" stopColor="#8B7BFF" />
                        </linearGradient>
                      </defs>
                      <circle
                        cx="48"
                        cy="48"
                        r="38"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="8"
                        className="text-slate-900/[0.06] dark:text-white/[0.08]"
                      />
                      <circle
                        cx="48"
                        cy="48"
                        r="38"
                        fill="none"
                        stroke="url(#fitRingGrad)"
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={2 * Math.PI * 38}
                        strokeDashoffset={
                          2 * Math.PI * 38 * (1 - report.personalFit.score / 100)
                        }
                        style={{ transition: "stroke-dashoffset 700ms ease" }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-2xl font-bold tracking-tight text-slate-950 tabular-nums dark:text-white">
                        {report.personalFit.score}
                      </span>
                      <span className="text-[10px] font-medium text-slate-400">
                        适配分
                      </span>
                    </div>
                  </div>

                  <div className="min-w-0 space-y-1.5">
                    <span className="ink-pill-cta inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold">
                      {report.personalFit.levelLabel}
                    </span>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {report.personalFit.verdict}
                    </p>
                  </div>
                </div>
              </div>

              {/* 4 Sub-scores */}
              <div className="grid gap-2.5 sm:grid-cols-2 lg:col-span-7">
                {report.personalFit.breakdown.map((item, idx) => {
                  const barGradients = [
                    "from-[#5B8CFF] to-[#79B4FF]",
                    "from-emerald-500 to-teal-400",
                    "from-[#7C6CF6] to-[#A78BFA]",
                    "from-amber-500 to-orange-400",
                  ];
                  return (
                    <div
                      key={item.key}
                      className="glass-card-soft flex flex-col justify-between rounded-2xl p-3.5"
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-800 dark:text-slate-100">
                            {item.label}
                          </span>
                          <span className="font-bold text-slate-950 tabular-nums dark:text-white">
                            {item.score}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-900/[0.06] dark:bg-white/[0.08]">
                          <div
                            className={`h-full rounded-full bg-gradient-to-r ${barGradients[idx % barGradients.length]}`}
                            style={{ width: `${item.score}%` }}
                          />
                        </div>
                      </div>
                      <p className="mt-2 text-[11.5px] leading-relaxed text-slate-500 dark:text-slate-400">
                        {item.note}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 3 Frosted Pastel Columns: Synergies / Friction / Tailored Advice */}
            <div className="grid gap-3.5 md:grid-cols-3">
              <div className="glass-pastel-mint rounded-[22px] p-4">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
                  <Sparkles className="h-3.5 w-3.5" />
                  你的天然优势加成
                </div>
                <ul className="space-y-2">
                  {report.personalFit.synergies.map((s, i) => (
                    <li
                      key={`syn-${i}`}
                      className="flex items-start gap-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200"
                    >
                      <span className="mt-0.5 font-bold text-emerald-600 dark:text-emerald-400">
                        +
                      </span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="glass-pastel-rose rounded-[22px] p-4">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-rose-800 dark:text-rose-200">
                  <Flame className="h-3.5 w-3.5" />
                  可能消耗你的卡点
                </div>
                <ul className="space-y-2">
                  {report.personalFit.frictionPoints.map((f, i) => (
                    <li
                      key={`fric-${i}`}
                      className="flex items-start gap-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200"
                    >
                      <span className="mt-0.5 font-bold text-rose-600 dark:text-rose-400">
                        !
                      </span>
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="glass-pastel-sky rounded-[22px] p-4">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#2356C9] dark:text-[#96BEFF]">
                  <Compass className="h-3.5 w-3.5" />
                  专属于你的执行打法
                </div>
                <ul className="space-y-2">
                  {report.personalFit.tailoredAdvice.map((a, i) => (
                    <li
                      key={`adv-${i}`}
                      className="flex items-start gap-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200"
                    >
                      <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4D7CFF]" />
                      <span>{a}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="glass-pastel-violet flex flex-wrap items-center justify-between gap-3 rounded-[22px] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="glass-pill flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl text-[#6A5AE0] dark:text-[#B8AEFF]">
              <UserCheck className="h-4.5 w-4.5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-900 dark:text-white">
                想知道这个点子适不适合「现在的你」来做？
              </div>
              <p className="text-[11.5px] text-slate-600 dark:text-slate-300">
                花 30 秒点选你的每周可支配时间、MBTI 与技能树，重新评估即可解锁专属 Founder-Idea Fit 适配度分析
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenProfile}
            className="ink-pill-cta shrink-0 rounded-full px-4 py-2 text-xs font-medium"
          >
            填写个人画像 →
          </button>
        </section>
      )}

      {/* Per-Dimension Deep Diagnosis Translucent Frosted Pastel Cards (Image 3 style) */}
      <section className="space-y-3.5">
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
                className={`group cursor-pointer rounded-[24px] p-4.5 transition-all duration-200 ${theme.glass} ${
                  isActive
                    ? `-translate-y-1 ring-2 ${theme.ring}`
                    : "hover:-translate-y-0.5"
                }`}
              >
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

                  <span className="glass-pill inline-flex items-center rounded-full px-3 py-0.5 text-xs font-bold text-slate-900 tabular-nums dark:text-white">
                    {dim.score} 分
                  </span>
                </div>

                <p className="mt-2.5 text-[13px] leading-relaxed font-medium text-slate-800 dark:text-slate-100">
                  {dim.summary}
                </p>

                <div className="mt-3 space-y-1.5 text-xs leading-relaxed">
                  <div className="flex items-start gap-2 text-slate-600 dark:text-slate-300">
                    <span className="mt-0.5 shrink-0 rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 shadow-2xs dark:bg-emerald-500/20 dark:text-emerald-300">
                      优势
                    </span>
                    <span>{dim.strength}</span>
                  </div>
                  <div className="flex items-start gap-2 text-slate-600 dark:text-slate-300">
                    <span className="mt-0.5 shrink-0 rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-semibold text-rose-700 shadow-2xs dark:bg-rose-500/20 dark:text-rose-300">
                      风险
                    </span>
                    <span>{dim.risk}</span>
                  </div>
                </div>

                <div className="mt-3.5 rounded-2xl bg-white/75 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_10px_-4px_rgba(15,23,42,0.06)] backdrop-blur-md dark:bg-[#141720]/70 dark:text-slate-200">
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
        <div className="glass-panel rounded-[26px] p-5 lg:col-span-7">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="ink-pill-cta flex h-8 w-8 items-center justify-center rounded-2xl">
              <Compass className="h-4 w-4" />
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

          <div className="space-y-3">
            {report.actionPlan.map((step, i) => (
              <div
                key={`${step.priority}-${i}`}
                className="glass-card-soft rounded-2xl p-4 transition hover:-translate-y-0.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={
                        step.priority === "P0"
                          ? "ink-pill-cta rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                          : step.priority === "P1"
                            ? "periwinkle-card rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white"
                            : "glass-pill rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                      }
                    >
                      {step.priority}
                    </span>
                    <h4 className="text-xs font-semibold text-slate-900 dark:text-white">
                      {step.title}
                    </h4>
                  </div>

                  <span className="keycap rounded-lg px-2 py-0.5 text-[10px] font-medium text-slate-500 dark:text-slate-300">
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

        <div className="flex flex-col gap-4 lg:col-span-5">
          <div className="glass-panel rounded-[26px] p-5">
            <div className="mb-3 flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-rose-500" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                关键风险与核心亮点
              </h3>
            </div>

            <div className="space-y-2.5">
              {report.highlights.slice(0, 2).map((h, i) => (
                <div
                  key={`hl-${i}`}
                  className="glass-pastel-mint flex items-start gap-2 rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200"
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
                  className="glass-pastel-rose flex items-start gap-2 rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200"
                >
                  <span className="mt-0.5 shrink-0 font-bold text-rose-600 dark:text-rose-400">
                    !
                  </span>
                  <span>{r}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-pastel-iris relative flex-1 overflow-hidden rounded-[26px] p-5">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-10 -bottom-10 h-32 w-32 rounded-full bg-[#5B8CFF]/20 blur-2xl"
            />
            <div className="relative mb-3 flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-[#4C79F0] dark:text-[#8FB5FF]" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                差异化破局灵感
              </h3>
            </div>
            <ul className="relative space-y-2.5">
              {report.differentiationIdeas.map((idea, i) => (
                <li
                  key={`diff-${i}`}
                  className="flex items-start gap-2 text-xs leading-relaxed text-slate-700 dark:text-slate-200"
                >
                  <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5B8CFF]" />
                  <span>{idea}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Floating Frosted Capsule Dock (Directly inspired by Reference Image 1) */}
      <div className="pointer-events-none sticky bottom-3 z-20 flex justify-center">
        <div className="glass-dock pointer-events-auto inline-flex items-center gap-1 rounded-full p-1.5">
          <button
            type="button"
            onClick={onToggleComposer}
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-900/[0.06] hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
            title="修改点子"
          >
            <PenLine className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">修改点子</span>
          </button>

          <button
            type="button"
            onClick={onOpenProfile}
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-900/[0.06] hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
            title="个人适配度画像"
          >
            <UserCheck className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">个人画像</span>
          </button>

          <button
            type="button"
            onClick={onOpenDimensions}
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-900/[0.06] hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
            title="自定义六维"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">调维度</span>
          </button>

          <button
            type="button"
            disabled={isEvaluating}
            onClick={onReEvaluate}
            className="ink-pill-cta flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium disabled:opacity-50"
            title="重新评估"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isEvaluating ? "animate-spin" : ""}`} />
            <span>重评</span>
          </button>

          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-900/[0.06] hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
            title="复制 Markdown 报告"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">{copied ? "已复制" : "复制"}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-900/[0.06] hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
            title="模型与 API 设置"
          >
            <Cpu className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">模型</span>
          </button>
        </div>
      </div>
    </div>
  );
}
