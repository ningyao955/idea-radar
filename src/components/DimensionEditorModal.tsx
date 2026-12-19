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
  { label: "1.0×", value: 1.0 },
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4 backdrop-blur-sm dark:bg-black/60"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="自定义六维评估维度"
        className="frosted-modal relative max-h-[88vh] w-full max-w-2xl overflow-hidden rounded-[28px] border border-white/75 dark:border-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle periwinkle ambient light inspired by tactile frosted card */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-gradient-to-br from-[#5B8CFF]/30 via-[#7C6CF6]/20 to-transparent blur-3xl"
        />

        {/* Header */}
        <div className="relative flex items-center justify-between border-b border-slate-200/70 px-6 py-4 dark:border-white/[0.08]">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#14161A] text-white dark:bg-white dark:text-[#14161A]">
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
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
            aria-label="关闭弹窗"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="relative max-h-[62vh] space-y-3 overflow-y-auto px-6 py-5">
          {draft.map((dim, idx) => (
            <div
              key={dim.id}
              className="rounded-2xl border border-slate-200/75 bg-white/80 p-4 transition focus-within:border-[#5B8CFF]/60 focus-within:ring-2 focus-within:ring-[#5B8CFF]/15 dark:border-white/[0.08] dark:bg-white/[0.03]"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[11px] font-semibold text-white tabular-nums dark:bg-white dark:text-slate-950">
                  {idx + 1}
                </span>

                <input
                  type="text"
                  maxLength={14}
                  value={dim.name}
                  onChange={(e) => updateItem(idx, { name: e.target.value })}
                  placeholder="维度名称（如：痛点刚需）"
                  className="min-w-[140px] flex-1 rounded-full border border-slate-200/80 bg-slate-50/80 px-3.5 py-1.5 text-sm font-medium text-slate-900 outline-none transition focus:border-[#5B8CFF] focus:bg-white dark:border-white/10 dark:bg-white/[0.05] dark:text-white dark:focus:bg-[#161922]"
                />

                <div className="flex items-center gap-1 rounded-full bg-slate-100/90 p-1 dark:bg-white/[0.06]">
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
                            ? "rounded-full bg-[#14161A] px-2 py-0.5 text-[11px] font-medium text-white shadow-xs dark:bg-white dark:text-[#14161A]"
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
                  className="w-full rounded-xl border border-transparent bg-slate-50/90 px-3 py-1.5 text-xs text-slate-600 outline-none transition focus:border-[#5B8CFF]/50 focus:bg-white focus:text-slate-900 dark:bg-white/[0.04] dark:text-slate-300 dark:focus:bg-[#161922] dark:focus:text-white"
                />
              </div>
            </div>
          ))}

          {error ? (
            <p className="rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-600 dark:bg-rose-500/10 dark:text-rose-300">
              {error}
            </p>
          ) : null}
        </div>

        {/* Footer */}
        <div className="relative flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/70 bg-slate-50/70 px-6 py-4 dark:border-white/[0.08] dark:bg-white/[0.02]">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 shadow-xs transition hover:border-slate-300 hover:text-slate-900 dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300 dark:hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            恢复模板默认
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full px-4 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10"
            >
              取消
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="rounded-full bg-[#14161A] px-5 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-[#232730] active:scale-[0.98] dark:bg-white dark:text-[#14161A] dark:hover:bg-slate-100"
            >
              保存六维配置
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
