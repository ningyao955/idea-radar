"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  Eye,
  EyeOff,
  Loader2,
  PlugZap,
  ShieldCheck,
  X,
} from "lucide-react";
import { PROVIDER_PRESETS } from "@/lib/presets";
import type { ModelConfig, ProviderId, QuotaSnapshot } from "@/types/evaluation";

export interface ServerLlmStatus {
  serverConfigured: boolean;
  serverModel: string | null;
  providerLabel: string | null;
  quota: QuotaSnapshot | null;
}

interface ModelSettingsModalProps {
  open: boolean;
  config: ModelConfig;
  serverStatus: ServerLlmStatus;
  onClose: () => void;
  onSave: (config: ModelConfig) => void;
}

export function ModelSettingsModal({
  open,
  config,
  serverStatus,
  onClose,
  onSave,
}: ModelSettingsModalProps) {
  const [draft, setDraft] = useState<ModelConfig>(config);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (open) {
      setDraft({ ...config });
      setTestResult(null);
      setShowKey(false);
    }
  }, [open, config]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const selectProvider = (providerId: ProviderId) => {
    const preset = PROVIDER_PRESETS.find((p) => p.id === providerId);
    if (!preset) return;
    setDraft((prev) => ({
      ...prev,
      mode: "custom",
      provider: providerId,
      baseUrl: preset.baseUrl,
      model: preset.defaultModel,
    }));
    setTestResult(null);
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/test-connection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          baseUrl: draft.baseUrl,
          apiKey: draft.apiKey,
          model: draft.model,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        latencyMs?: number;
        error?: string;
      };
      if (data.ok) {
        setTestResult({
          ok: true,
          message: `连接成功（响应耗时 ${data.latencyMs ?? 0}ms），可以开始评估。`,
        });
      } else {
        setTestResult({
          ok: false,
          message: data.error || "连接失败，请核对接口地址、模型名与 API Key。",
        });
      }
    } catch {
      setTestResult({
        ok: false,
        message: "无法访问测试接口，请检查网络连接后重试。",
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = () => {
    onSave(draft);
    onClose();
  };

  const activePreset = PROVIDER_PRESETS.find((p) => p.id === draft.provider);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/25 p-4 backdrop-blur-sm dark:bg-black/60"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="AI 评分引擎与模型配置"
        className="frosted-modal relative max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-[28px] border border-white/75 dark:border-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-gradient-to-br from-[#5B8CFF]/32 via-[#7C6CF6]/22 to-transparent blur-3xl"
        />

        {/* Header */}
        <div className="relative flex items-center justify-between border-b border-slate-200/70 px-6 py-4 dark:border-white/[0.08]">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#14161A] text-white dark:bg-white dark:text-[#14161A]">
              <Cpu className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-semibold tracking-tight text-slate-900 dark:text-white">
                AI 评分引擎与模型配置
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                全站默认采用真实大模型评估；免费额度用完可随时切为自带 API Key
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
        <div className="relative max-h-[64vh] space-y-5 overflow-y-auto px-6 py-5">
          {/* 2 Real-AI Modes Only */}
          <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100/85 p-1.5 dark:bg-white/[0.05]">
            <button
              type="button"
              onClick={() => setDraft((p) => ({ ...p, mode: "server" }))}
              className={
                draft.mode === "server"
                  ? "flex items-center justify-center gap-1.5 rounded-xl bg-[#14161A] px-3 py-2 text-xs font-medium text-white shadow-sm dark:bg-white dark:text-[#14161A]"
                  : "flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-600 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              官方托管 DeepSeek（默认）
            </button>

            <button
              type="button"
              onClick={() => setDraft((p) => ({ ...p, mode: "custom" }))}
              className={
                draft.mode === "custom"
                  ? "flex items-center justify-center gap-1.5 rounded-xl bg-[#14161A] px-3 py-2 text-xs font-medium text-white shadow-sm dark:bg-white dark:text-[#14161A]"
                  : "flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-600 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }
            >
              <PlugZap className="h-3.5 w-3.5" />
              自带 API Key（无限制）
            </button>
          </div>

          {draft.mode === "server" ? (
            <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white/85 p-4 dark:border-white/10 dark:bg-white/[0.03]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">
                    {serverStatus.providerLabel || "DeepSeek"} ·{" "}
                    <span className="font-mono">
                      {serverStatus.serverModel || "deepseek-chat"}
                    </span>
                  </span>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    密钥仅加密保存在 Cloudflare Secret 中，绝不暴露给浏览器
                  </p>
                </div>

                <span
                  className={
                    serverStatus.serverConfigured
                      ? "inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                      : "inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                  }
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      serverStatus.serverConfigured ? "bg-emerald-500" : "bg-amber-500"
                    }`}
                  />
                  {serverStatus.serverConfigured ? "已就绪" : "待配置 Secret"}
                </span>
              </div>

              {serverStatus.serverConfigured && serverStatus.quota ? (
                <div className="rounded-xl bg-slate-50/90 px-3.5 py-2.5 text-xs text-slate-600 dark:bg-white/[0.04] dark:text-slate-300">
                  <div className="flex items-center justify-between">
                    <span>今日免费体验额度</span>
                    <span className="font-semibold text-slate-900 tabular-nums dark:text-white">
                      {serverStatus.quota.globalExhausted
                        ? "全站今日已达上限"
                        : `剩余 ${serverStatus.quota.ipRemaining} / ${serverStatus.quota.ipLimit} 次`}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                    为防止接口被刷，托管模式默认限流 3 次/分钟、每 IP 每日{" "}
                    {serverStatus.quota.ipLimit} 次（北京时间次日 00:00 自动重置）。
                  </p>
                </div>
              ) : (
                <p className="rounded-xl bg-amber-50/80 px-3.5 py-2.5 text-xs leading-relaxed text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
                  服务端尚未写入 Cloudflare Secret（<code className="font-mono">LLM_API_KEY</code>
                  ）。站长在终端运行 <code className="font-mono">npx wrangler secret put LLM_API_KEY</code>{" "}
                  写入后即可立即生效；访客也可切到右侧「自带 API Key」模式直接使用。
                </p>
              )}
            </div>
          ) : null}

          {draft.mode === "custom" ? (
            <div className="space-y-4">
              {/* Provider preset grid */}
              <div>
                <label className="mb-2 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  快速选择模型平台（自动填入接口地址）
                </label>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {PROVIDER_PRESETS.map((preset) => {
                    const active = draft.provider === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => selectProvider(preset.id)}
                        className={
                          active
                            ? "periwinkle-card rounded-2xl p-3 text-left text-white transition"
                            : "rounded-2xl border border-slate-200/80 bg-white/80 p-3 text-left transition hover:border-slate-300 hover:bg-white dark:border-white/[0.08] dark:bg-white/[0.03] dark:hover:border-white/20"
                        }
                      >
                        <div className="text-xs font-semibold">{preset.name}</div>
                        <div
                          className={`mt-1 line-clamp-2 text-[11px] leading-snug ${
                            active
                              ? "text-white/85"
                              : "text-slate-500 dark:text-slate-400"
                          }`}
                        >
                          {preset.description}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Endpoint & Credentials */}
              <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white/80 p-4 dark:border-white/[0.08] dark:bg-white/[0.03]">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    API Base URL（OpenAI 兼容 HTTPS 端点）
                  </label>
                  <input
                    type="url"
                    value={draft.baseUrl}
                    onChange={(e) => {
                      setDraft((p) => ({ ...p, baseUrl: e.target.value }));
                      setTestResult(null);
                    }}
                    placeholder="https://api.deepseek.com/v1"
                    className="w-full rounded-full border border-slate-200/90 bg-slate-50/80 px-4 py-2 font-mono text-xs text-slate-900 outline-none transition focus:border-[#5B8CFF] focus:bg-white dark:border-white/10 dark:bg-white/[0.05] dark:text-white"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      模型名称 (Model ID)
                    </label>
                    <input
                      type="text"
                      value={draft.model}
                      onChange={(e) => {
                        setDraft((p) => ({ ...p, model: e.target.value }));
                        setTestResult(null);
                      }}
                      placeholder={activePreset?.defaultModel || "deepseek-chat"}
                      className="w-full rounded-full border border-slate-200/90 bg-slate-50/80 px-4 py-2 font-mono text-xs text-slate-900 outline-none transition focus:border-[#5B8CFF] focus:bg-white dark:border-white/10 dark:bg-white/[0.05] dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      你的 API Key（仅存本机浏览器）
                    </label>
                    <div className="relative">
                      <input
                        type={showKey ? "text" : "password"}
                        value={draft.apiKey}
                        onChange={(e) => {
                          setDraft((p) => ({ ...p, apiKey: e.target.value }));
                          setTestResult(null);
                        }}
                        placeholder={activePreset?.placeholderKey || "sk-..."}
                        className="w-full rounded-full border border-slate-200/90 bg-slate-50/80 py-2 pr-10 pl-4 font-mono text-xs text-slate-900 outline-none transition focus:border-[#5B8CFF] focus:bg-white dark:border-white/10 dark:bg-white/[0.05] dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => setShowKey((v) => !v)}
                        className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        aria-label={showKey ? "隐藏密钥" : "显示密钥"}
                      >
                        {showKey ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Test connection action */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-slate-400 dark:text-slate-500">
                    自带 Key 不消耗站点每日配额，也不会被服务端存储
                  </span>
                  <button
                    type="button"
                    disabled={testing || !draft.baseUrl || !draft.model}
                    onClick={handleTest}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition hover:border-slate-300 hover:text-slate-950 disabled:opacity-50 dark:border-white/10 dark:bg-white/[0.06] dark:text-slate-200"
                  >
                    {testing ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <PlugZap className="h-3.5 w-3.5 text-[#5B8CFF]" />
                    )}
                    {testing ? "正在测试..." : "测试连通性"}
                  </button>
                </div>

                {testResult ? (
                  <div
                    className={`flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-xs ${
                      testResult.ok
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                        : "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                    }`}
                  >
                    {testResult.ok ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    ) : (
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    )}
                    <span className="leading-relaxed">{testResult.message}</span>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="relative flex items-center justify-end gap-2.5 border-t border-slate-200/70 bg-slate-50/70 px-6 py-4 dark:border-white/[0.08] dark:bg-white/[0.02]">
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
            保存并启用
          </button>
        </div>
      </div>
    </div>
  );
}
