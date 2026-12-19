"use client";

import React, { useEffect, useState } from "react";
import { RotateCcw, SlidersHorizontal, X } from "lucide-react";
import type { DimensionDef } from "@/types/evaluation";

interface DimensionEditorModalProps {
  open: boolean;
  templateName: string;
  dimensions: DimensionDef[];
  defaultDimensions: DimensionDef[];
  onClose: () => void;
  onSave: (dimensions: DimensionDef[]) => void;
}

const WEIGHT_OPTIONS = [
  { label: "0.8×", value: 0.8 },
  { label: "0.9×", value: 0.9 },
  { label: "1.0×", value: 1.0 },
  { label: "1.1×", value: 1.1 },
  { label: "1.2×", value: 1.2 },
  { label: "1.5×", value: 1.5 },
];

export function DimensionEditorModal({
  open,
  templateName,
  dimensions,
  defaultDimensions,
  onClose,
  onSave,
}: DimensionEditorModalProps) {
  const [draft, setDraft] = useState<DimensionDef[]>(dimensions);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(dimensions.map((d) => ({ ...d })));
      setError(null);
    }
  }, [open, dimensions]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const updateItem = (index: number, patch: Partial<DimensionDef>) => {
    setDraft((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    );
    setError(null);
  };

  const handleReset = () => {
    setDraft(defaultDimensions.map((d) => ({ ...d })));
    setError(null);
  };

  const handleSave = () => {
    for (let i = 0; i < draft.length; i++) {
      if (!draft[i].name.trim()) {
        setError(`第 ${i + 1} 个维度名称不能为空`);
        return;
      }
      if (!draft[i].description.trim()) {
        setError(`请填写「${draft[i].name}」的评估说明`);
        return;
      }
    }
    onSave(
      draft.map((d) => ({
        ...d,
        name: d.name.trim(),
        shortName: d.name.trim().slice(0, 8),
        description: d.description.trim(),
      })),
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/18 p-4 backdrop-blur-md dark:bg-black/55"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="自定义六维评估维度"
        className="frosted-modal relative max-h-[88vh] w-full max-w-2xl overflow-hidden rounded-[30px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Image 6 inspired prism ambient light leak across the top-right frosted edge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 h-72 w-72 rounded-full bg-gradient-to-br from-[#6B8AFF]/42 via-[#7C6CF6]/28 to-cyan-300/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-gradient-to-tr from-amber-200/35 via-sky-200/20 to-transparent blur-3xl dark:from-indigo-500/15"
        />

        {/* Header */}
        <div className="relative flex items-center justify-between px-6 py-4.5">
          <div className="flex items-center gap-3">
            <div className="ink-pill-cta flex h-9 w-9 items-center justify-center rounded-2xl">
              <SlidersHorizontal className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-semibold tracking-tight text-slate-900 dark:text-white">
                自定义六维评估维度
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                基于「{templateName}」微调维度名称、评判标准与加权系数
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="glass-pill flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
            aria-label="关闭弹窗"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="glass-divider h-px w-full" />

        {/* Body */}
        <div className="relative max-h-[60vh] space-y-3 overflow-y-auto px-6 py-5">
          {draft.map((dim, idx) => (
            <div
              key={dim.id}
              className="glass-card-soft rounded-2xl p-4 transition"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#14161A] text-[11px] font-semibold text-white tabular-nums dark:bg-white dark:text-[#14161A]">
                  {idx + 1}
                </span>

                <input
                  type="text"
                  maxLength={14}
                  value={dim.name}
                  onChange={(e) => updateItem(idx, { name: e.target.value })}
                  placeholder="维度名称（如：痛点刚需）"
                  className="glass-input min-w-[140px] flex-1 rounded-full px-3.5 py-1.5 text-sm font-medium text-slate-900 outline-none dark:text-white"
                />

                <div className="flex items-center gap-1 rounded-full bg-slate-900/[0.045] p-1 dark:bg-white/[0.06]">
                  <span className="px-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    权重
                  </span>
                  {WEIGHT_OPTIONS.map((w) => {
                    const active = Math.abs((dim.weight ?? 1) - w.value) < 0.05;
                    return (
                      <button
                        key={w.value}
                        type="button"
                        onClick={() => updateItem(idx, { weight: w.value })}
                        className={
                          active
                            ? "ink-pill-cta rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                            : "rounded-full px-2 py-0.5 text-[11px] font-medium text-slate-600 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                        }
                      >
                        {w.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-2.5 pl-8.5">
                <input
                  type="text"
                  maxLength={120}
                  value={dim.description}
                  onChange={(e) => updateItem(idx, { description: e.target.value })}
                  placeholder="描述该维度的具体评估侧重点，AI 将严格按此标准打分..."
                  className="glass-input w-full rounded-full px-3.5 py-1.5 text-xs text-slate-600 outline-none focus:text-slate-900 dark:text-slate-300 dark:focus:text-white"
                />
              </div>
            </div>
          ))}

          {error ? (
            <p className="rounded-2xl bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-300">
              {error}
            </p>
          ) : null}
        </div>

        <div className="glass-divider h-px w-full" />

        {/* Footer */}
        <div className="relative flex flex-wrap items-center justify-between gap-3 bg-white/35 px-6 py-4 dark:bg-white/[0.02]">
          <button
            type="button"
            onClick={handleReset}
            className="glass-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium text-slate-600 transition hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            恢复模板默认
          </button>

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
              保存六维配置
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
