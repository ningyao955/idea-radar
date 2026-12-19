"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Cpu,
  Eye,
  EyeOff,
  Loader2,
  PlugZap,
  Server,
  Sparkles,
  X,
  AlertCircle,
} from "lucide-react";
import { PROVIDER_PRESETS } from "@/lib/presets";
import type { ModelConfig, ProviderId } from "@/types/evaluation";

export interface ServerLlmStatus {
  serverConfigured: boolean;
  serverModel: string | null;
  serverHost: string | null;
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
          message: `连接成功（响应耗时 ${data.latencyMs ?? 0}ms），可以开始真实大模型评估。`,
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
        message: "无法访问本地测试接口，请确认服务正在运行。",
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
                兼容 DeepSeek、OpenAI、Gemini、硅基流动、OpenRouter 及本地 Ollama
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
          {/* Mode selector pills */}
          <div className="flex flex-wrap gap-2 rounded-2xl bg-slate-100/85 p-1.5 dark:bg-white/[0.05]">
            <button
              type="button"
              onClick={() => setDraft((p) => ({ ...p, mode: "demo", provider: "demo" }))}
              className={
                draft.mode === "demo"
                  ? "flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#14161A] px-3 py-2 text-xs font-medium text-white shadow-sm dark:bg-white dark:text-[#14161A]"
                  : "flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-600 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }
            >
              <Sparkles className="h-3.5 w-3.5" />
              内置智能演示（免 Key）
            </button>

            <button
              type="button"
              onClick={() =>
                setDraft((p) => ({
                  ...p,
                  mode: "custom",
                  provider: p.provider === "demo" ? "deepseek" : p.provider,
                }))
              }
              className={
                draft.mode === "custom"
                  ? "flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#14161A] px-3 py-2 text-xs font-medium text-white shadow-sm dark:bg-white dark:text-[#14161A]"
                  : "flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-600 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }
            >
              <PlugZap className="h-3.5 w-3.5" />
              自定义大模型 API
            </button>

            <button
              type="button"
              onClick={() => setDraft((p) => ({ ...p, mode: "server" }))}
              className={
                draft.mode === "server"
                  ? "flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#14161A] px-3 py-2 text-xs font-medium text-white shadow-sm dark:bg-white dark:text-[#14161A]"
                  : "flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-600 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }
            >
              <Server className="h-3.5 w-3.5" />
              服务端 .env 配置
            </button>
          </div>

          {draft.mode === "demo" ? (
            <div className="rounded-2xl border border-indigo-200/70 bg-gradient-to-br from-indigo-50/80 via-white to-sky-50/70 p-4 dark:border-indigo-400/20 dark:from-indigo-500/10 dark:via-[#161922] dark:to-sky-500/10">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#5B8CFF]/15 text-[#4674EB] dark:text-[#7FA6FF]">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div className="space-y-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    开箱即用的本地启发式评分演示模式
                  </p>
                  <p>
                    无需填写任何 API Key，即可实时体验六维雷达图渲染、自定义维度加权、分维度诊断与行动清单。当你准备好获取更深度的个性化点评时，可随时切换到「自定义大模型 API」接入 DeepSeek / OpenAI / Gemini。
                  </p>
                </div>
              </div>
            </div>
          ) : null}

          {draft.mode === "server" ? (
            <div className="rounded-2xl border border-slate-200/80 bg-white/80 p-4 dark:border-white/10 dark:bg-white/[0.03]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900 dark:text-white">
                  服务端环境变量状态
                </span>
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
                  {serverStatus.serverConfigured ? "已配置可用" : "未检测到 LLM_API_KEY"}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {serverStatus.serverConfigured
                  ? `当前服务端模型：${serverStatus.serverModel}（主机：${serverStatus.serverHost}）。密钥仅保存在服务端内存中，不会暴露到浏览器。`
                  : "如需统一由服务端调用模型，请在项目根目录复制 .env.example 为 .env.local，并填入 LLM_BASE_URL、LLM_API_KEY 与 LLM_MODEL 后重启开发服务器。"}
              </p>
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
                    API Base URL（OpenAI 兼容端点）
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
                      API Key（仅存本机浏览器）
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
                    请求通过本地 Next.js 接口转发，避免浏览器跨域限制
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
