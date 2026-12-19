"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Clock,
  Compass,
  Rocket,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  Wallet,
  Workflow,
  Wrench,
  X,
} from "lucide-react";
import {
  AI_WORKFLOW_OPTIONS,
  BUDGET_OPTIONS,
  DEFAULT_PERSONAL_PROFILE,
  GOAL_OPTIONS,
  MBTI_ARCHETYPES,
  RESOURCE_OPTIONS,
  RISK_STYLE_OPTIONS,
  SHIPPING_EXP_OPTIONS,
  SKILL_OPTIONS,
  TEAM_MODE_OPTIONS,
  WEEKLY_HOURS_OPTIONS,
} from "@/lib/profile-options";
import type { PersonalProfile } from "@/types/evaluation";

interface PersonalProfileModalProps {
  open: boolean;
  profile: PersonalProfile | null;
  onClose: () => void;
  onSave: (profile: PersonalProfile) => void;
  onClear: () => void;
}

const MBTI_PAIRS: Array<{
  idx: number;
  left: { code: string; label: string };
  right: { code: string; label: string };
}> = [
  { idx: 0, left: { code: "E", label: "E 外向" }, right: { code: "I", label: "I 内向" } },
  { idx: 1, left: { code: "N", label: "N 直觉" }, right: { code: "S", label: "S 实感" } },
  { idx: 2, left: { code: "T", label: "T 思考" }, right: { code: "F", label: "F 情感" } },
  { idx: 3, left: { code: "J", label: "J 判断" }, right: { code: "P", label: "P 感知" } },
];

export function PersonalProfileModal({
  open,
  profile,
  onClose,
  onSave,
  onClear,
}: PersonalProfileModalProps) {
  const [draft, setDraft] = useState<PersonalProfile>(
    profile ?? DEFAULT_PERSONAL_PROFILE,
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(
        profile
          ? {
              ...profile,
              skills: [...profile.skills],
              resources: [...profile.resources],
            }
          : { ...DEFAULT_PERSONAL_PROFILE },
      );
      setError(null);
    }
  }, [open, profile]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  const mbtiLetters = useMemo(() => {
    if (draft.mbti === "unknown" || draft.mbti.length !== 4) {
      return ["I", "N", "T", "J"];
    }
    return draft.mbti.split("");
  }, [draft.mbti]);

  if (!open) return null;

  const setMbtiLetter = (index: number, letter: string) => {
    const next = [...mbtiLetters];
    next[index] = letter;
    setDraft((prev) => ({ ...prev, mbti: next.join("") }));
  };

  const toggleSkill = (skill: string) => {
    setError(null);
    setDraft((prev) => {
      const exists = prev.skills.includes(skill);
      if (exists) {
        return { ...prev, skills: prev.skills.filter((s) => s !== skill) };
      }
      if (prev.skills.length >= 6) return prev;
      return { ...prev, skills: [...prev.skills, skill] };
    });
  };

  const toggleResource = (res: string) => {
    setDraft((prev) => {
      const exists = prev.resources.includes(res);
      if (exists) {
        return { ...prev, resources: prev.resources.filter((r) => r !== res) };
      }
      if (prev.resources.length >= 5) return prev;
      return { ...prev, resources: [...prev.resources, res] };
    });
  };

  const handleSave = () => {
    if (draft.skills.length === 0) {
      setError("请至少选择 1 项你当前具备的核心技能（没有编程经验可选「零代码 / 纯创意起步」）。");
      return;
    }
    onSave({
      ...draft,
      extraNote: (draft.extraNote ?? "").trim(),
    });
    onClose();
  };

  const mbtiArchetype =
    draft.mbti !== "unknown" ? MBTI_ARCHETYPES[draft.mbti] : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/18 p-4 backdrop-blur-md dark:bg-black/55"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="个人适配度画像问卷"
        className="frosted-modal relative max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-[30px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Soft prism light leaks matching Reference Image 6 */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 h-72 w-72 rounded-full bg-gradient-to-br from-[#6B8AFF]/42 via-[#8B7BFF]/28 to-cyan-300/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-gradient-to-tr from-emerald-200/30 via-sky-200/20 to-transparent blur-3xl dark:from-indigo-500/15"
        />

        {/* Header */}
        <div className="relative flex items-center justify-between gap-3 px-6 py-4.5">
          <div className="flex items-center gap-3">
            <div className="ink-pill-cta flex h-9 w-9 items-center justify-center rounded-2xl">
              <UserCheck className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-semibold tracking-tight text-slate-900 dark:text-white">
                个人画像 · Founder-Idea Fit 适配问卷
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                30 秒点选当前状态，AI 将结合你的时间、MBTI 与技能判断「这个点子多适合现在的你」
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="glass-pill flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
            aria-label="关闭弹窗"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="glass-divider h-px w-full" />

        {/* Body */}
        <div className="relative max-h-[64vh] space-y-5 overflow-y-auto px-6 py-5">
          {/* Master Enable Toggle */}
          <div className="glass-card-soft flex items-center justify-between rounded-2xl px-4 py-3">
            <div>
              <div className="text-xs font-semibold text-slate-900 dark:text-white">
                评估时生成「个人适配度」板块
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                画像仅保存在本机浏览器，开启后随点子一起送入 DeepSeek 深度分析
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draft.enabled}
              onClick={() => setDraft((p) => ({ ...p, enabled: !p.enabled }))}
              className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                draft.enabled
                  ? "bg-[#14161A] dark:bg-[#5B8CFF]"
                  : "bg-slate-300/80 dark:bg-white/15"
              }`}
            >
              <span
                className={`block h-4.5 w-4.5 rounded-full bg-white shadow-sm transition-transform ${
                  draft.enabled ? "translate-x-5.5" : "translate-x-1"
                }`}
              />
            </button>
          </div>

          {/* Q1: Weekly Available Time */}
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
              <Clock className="h-3.5 w-3.5 text-[#5B8CFF]" />
              1. 你最近每周能稳定投入多少时间？
            </label>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {WEEKLY_HOURS_OPTIONS.map((opt) => {
                const active = draft.weeklyHours === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, weeklyHours: opt.value }))}
                    className={
                      active
                        ? "periwinkle-card rounded-2xl p-3 text-left text-white transition"
                        : "glass-card-soft rounded-2xl p-3 text-left transition hover:-translate-y-0.5"
                    }
                  >
                    <div className="text-xs font-semibold">{opt.label}</div>
                    <div
                      className={`mt-0.5 text-[11px] ${
                        active ? "text-white/85" : "text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Q2: Interactive 4-axis MBTI Builder */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                <Sparkles className="h-3.5 w-3.5 text-[#7C6CF6]" />
                2. 你的 MBTI 性格类型
              </label>

              <button
                type="button"
                onClick={() =>
                  setDraft((p) => ({
                    ...p,
                    mbti: p.mbti === "unknown" ? "INTJ" : "unknown",
                  }))
                }
                className={
                  draft.mbti === "unknown"
                    ? "ink-pill-cta rounded-full px-3 py-0.5 text-[11px] font-medium"
                    : "glass-pill rounded-full px-3 py-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-300"
                }
              >
                {draft.mbti === "unknown" ? "已跳过 MBTI（点击重新选择）" : "不确定 / 跳过"}
              </button>
            </div>

            <div className="glass-card-soft space-y-3 rounded-[22px] p-4">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {MBTI_PAIRS.map((pair) => {
                  const selected = draft.mbti === "unknown" ? "" : mbtiLetters[pair.idx];
                  return (
                    <div
                      key={pair.idx}
                      className="grid grid-cols-2 gap-1 rounded-full bg-slate-900/[0.045] p-1 dark:bg-white/[0.06]"
                    >
                      {[pair.left, pair.right].map((side) => {
                        const isSelected = selected === side.code;
                        return (
                          <button
                            key={side.code}
                            type="button"
                            onClick={() => setMbtiLetter(pair.idx, side.code)}
                            className={
                              isSelected
                                ? "ink-pill-cta rounded-full py-1.5 text-[11px] font-semibold"
                                : "rounded-full py-1.5 text-[11px] font-medium text-slate-500 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                            }
                          >
                            {side.label}
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>

              {mbtiArchetype ? (
                <div className="flex items-center justify-between gap-2 rounded-2xl bg-white/60 px-3.5 py-2 text-xs dark:bg-white/[0.04]">
                  <span className="font-bold tracking-wide text-[#4D7CFF] dark:text-[#8FB5FF]">
                    {draft.mbti}
                  </span>
                  <span className="text-slate-600 dark:text-slate-300">
                    {mbtiArchetype}
                  </span>
                </div>
              ) : (
                <p className="text-center text-[11px] text-slate-400 dark:text-slate-500">
                  点选上方 4 组字母即可即时拼出你的 MBTI，或保持跳过
                </p>
              )}
            </div>
          </div>

          {/* Q3: Core Skill Stack */}
          <div className="space-y-2">
            <label className="flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-200">
              <span className="flex items-center gap-1.5">
                <Wrench className="h-3.5 w-3.5 text-emerald-500" />
                3. 你目前最擅长的技能栈（多选，1~6 项）
              </span>
              <span className="text-[11px] font-normal text-slate-400 tabular-nums">
                已选 {draft.skills.length}/6
              </span>
            </label>
            <div className="flex flex-wrap gap-2">
              {SKILL_OPTIONS.map((skill) => {
                const active = draft.skills.includes(skill);
                return (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => toggleSkill(skill)}
                    className={
                      active
                        ? "ink-pill-cta rounded-full px-3.5 py-1.5 text-xs font-medium"
                        : "glass-pill rounded-full px-3.5 py-1.5 text-xs font-medium text-slate-600 transition hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
                    }
                  >
                    {skill}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Q4: Existing Resources / Leverage */}
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
              <Compass className="h-3.5 w-3.5 text-amber-500" />
              4. 你手头现有的资源杠杆（可多选）
            </label>
            <div className="flex flex-wrap gap-2">
              {RESOURCE_OPTIONS.map((res) => {
                const active = draft.resources.includes(res);
                return (
                  <button
                    key={res}
                    type="button"
                    onClick={() => toggleResource(res)}
                    className={
                      active
                        ? "periwinkle-card rounded-full px-3.5 py-1.5 text-xs font-medium text-white"
                        : "glass-pill rounded-full px-3.5 py-1.5 text-xs font-medium text-slate-600 transition hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
                    }
                  >
                    {res}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Q5: Primary Goal */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              5. 做这个点子，你现阶段最看重的目标是什么？
            </label>
            <div className="grid gap-2 sm:grid-cols-2">
              {GOAL_OPTIONS.map((opt) => {
                const active = draft.goal === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, goal: opt.value }))}
                    className={
                      active
                        ? "ink-pill-cta rounded-2xl px-3.5 py-2.5 text-left text-xs font-medium"
                        : "glass-card-soft rounded-2xl px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 transition hover:-translate-y-0.5 dark:text-slate-200"
                    }
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Q6: Risk Appetite & Budget */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                6. 推进与风险偏好
              </label>
              <div className="space-y-1.5">
                {RISK_STYLE_OPTIONS.map((opt) => {
                  const active = draft.riskStyle === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setDraft((p) => ({ ...p, riskStyle: opt.value }))}
                      className={
                        active
                          ? "ink-pill-cta flex w-full items-center justify-between rounded-2xl px-3.5 py-2 text-left text-xs"
                          : "glass-card-soft flex w-full items-center justify-between rounded-2xl px-3.5 py-2 text-left text-xs text-slate-700 dark:text-slate-200"
                      }
                    >
                      <span className="font-semibold">{opt.label}</span>
                      <span
                        className={`text-[10.5px] ${
                          active ? "text-white/80 dark:text-slate-600" : "text-slate-400"
                        }`}
                      >
                        {opt.desc.slice(0, 11)}…
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                <Wallet className="h-3.5 w-3.5 text-indigo-500" />
                7. 可接受的月度启动预算
              </label>
              <div className="space-y-1.5">
                {BUDGET_OPTIONS.map((opt) => {
                  const active = draft.budget === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setDraft((p) => ({ ...p, budget: opt.value }))}
                      className={
                        active
                          ? "ink-pill-cta flex w-full items-center justify-between rounded-2xl px-3.5 py-2 text-left text-xs font-medium"
                          : "glass-card-soft flex w-full items-center justify-between rounded-2xl px-3.5 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200"
                      }
                    >
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Q8: AI Workflow Maturity */}
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
              <Workflow className="h-3.5 w-3.5 text-[#5B8CFF]" />
              8. 你目前的 AI 工具与工作流熟练度？
            </label>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {AI_WORKFLOW_OPTIONS.map((opt) => {
                const active = draft.aiWorkflow === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, aiWorkflow: opt.value }))}
                    className={
                      active
                        ? "periwinkle-card rounded-2xl p-3 text-left text-white transition"
                        : "glass-card-soft rounded-2xl p-3 text-left transition hover:-translate-y-0.5"
                    }
                  >
                    <div className="text-xs font-semibold">{opt.label}</div>
                    <div
                      className={`mt-1 text-[11px] leading-snug ${
                        active ? "text-white/85" : "text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Q9 & Q10: Team Mode & Shipping Experience */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                <Users className="h-3.5 w-3.5 text-emerald-500" />
                9. 当前协作形态
              </label>
              <div className="space-y-1.5">
                {TEAM_MODE_OPTIONS.map((opt) => {
                  const active = draft.teamMode === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setDraft((p) => ({ ...p, teamMode: opt.value }))}
                      className={
                        active
                          ? "ink-pill-cta flex w-full flex-col rounded-2xl px-3.5 py-2 text-left text-xs"
                          : "glass-card-soft flex w-full flex-col rounded-2xl px-3.5 py-2 text-left text-xs text-slate-700 dark:text-slate-200"
                      }
                    >
                      <span className="font-semibold">{opt.label}</span>
                      <span
                        className={`mt-0.5 text-[10.5px] ${
                          active ? "text-white/80 dark:text-slate-600" : "text-slate-400"
                        }`}
                      >
                        {opt.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                <Rocket className="h-3.5 w-3.5 text-[#7C6CF6]" />
                10. 过往从 0 到 1 上线经历
              </label>
              <div className="space-y-1.5">
                {SHIPPING_EXP_OPTIONS.map((opt) => {
                  const active = draft.shippingExperience === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({ ...p, shippingExperience: opt.value }))
                      }
                      className={
                        active
                          ? "ink-pill-cta flex w-full flex-col rounded-2xl px-3.5 py-2 text-left text-xs"
                          : "glass-card-soft flex w-full flex-col rounded-2xl px-3.5 py-2 text-left text-xs text-slate-700 dark:text-slate-200"
                      }
                    >
                      <span className="font-semibold">{opt.label}</span>
                      <span
                        className={`mt-0.5 text-[10.5px] ${
                          active ? "text-white/80 dark:text-slate-600" : "text-slate-400"
                        }`}
                      >
                        {opt.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Optional 1-line Note */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              补充一句你的独特情况（选填，120 字以内）
            </label>
            <input
              type="text"
              maxLength={120}
              value={draft.extraNote ?? ""}
              onChange={(e) => setDraft((p) => ({ ...p, extraNote: e.target.value }))}
              placeholder="例如：有 3000 粉小红书设计号 / 在跨境电商公司上班 / 特别抗拒做重客服……"
              className="glass-input w-full rounded-full px-4 py-2 text-xs text-slate-800 placeholder:text-slate-400 outline-none dark:text-slate-100"
            />
          </div>

          {error ? (
            <p className="rounded-2xl bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-300">
              {error}
            </p>
          ) : null}
        </div>

        <div className="glass-divider h-px w-full" />

        {/* Footer */}
        <div className="relative flex flex-wrap items-center justify-between gap-3 bg-white/35 px-6 py-4 dark:bg-white/[0.02]">
          {profile ? (
            <button
              type="button"
              onClick={() => {
                onClear();
                onClose();
              }}
              className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-rose-600 transition hover:text-rose-700 dark:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              清空个人画像
            </button>
          ) : (
            <span className="text-[11px] text-slate-400 dark:text-slate-500">
              信息仅保存在你当前浏览器中
            </span>
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full px-4 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-900/[0.05] hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10"
            >
              取消
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="ink-pill-cta rounded-full px-5 py-2 text-xs font-medium active:scale-[0.98]"
            >
              保存画像并启用适配分析
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
