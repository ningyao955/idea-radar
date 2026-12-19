"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Cpu,
  FolderKanban,
  Hexagon,
  Layers,
  Loader2,
  Menu,
  Moon,
  SlidersHorizontal,
  Sparkles,
  Sun,
  UserCheck,
  Wand2,
  X,
} from "lucide-react";
import { DimensionEditorModal } from "@/components/DimensionEditorModal";
import { EvaluationResults } from "@/components/EvaluationResults";
import {
  ModelSettingsModal,
  type ServerLlmStatus,
} from "@/components/ModelSettingsModal";
import { PersonalProfileModal } from "@/components/PersonalProfileModal";
import { RadarChart } from "@/components/RadarChart";
import { EXAMPLE_IDEAS, TEMPLATE_PRESETS, getTemplateById } from "@/lib/presets";
import { formatProfileSummaryLine } from "@/lib/profile-options";
import {
  DEFAULT_MODEL_CONFIG,
  loadCustomDimensions,
  loadModelConfig,
  loadPersonalProfile,
  saveCustomDimensions,
  saveModelConfig,
  savePersonalProfile,
  saveThemePreference,
} from "@/lib/storage";
import type {
  DimensionDef,
  EvaluationReport,
  ExampleIdea,
  IdeaStage,
  ModelConfig,
  PersonalProfile,
  QuotaSnapshot,
} from "@/types/evaluation";

const STAGE_OPTIONS: Array<{ value: IdeaStage; label: string }> = [
  { value: "idea", label: "灵感构思" },
  { value: "prototype", label: "原型验证" },
  { value: "launched", label: "已上线" },
];

const DOT_COLORS = [
  "bg-[#7C6CF6]",
  "bg-[#5B8CFF]",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-indigo-500",
  "bg-rose-500",
];

const PREVIEW_SCORES = [74, 80, 68, 72, 76, 66];

export function IdeaRadarApp() {
  const [templateId, setTemplateId] = useState<string>("ai-tool");
  const [customDimsMap, setCustomDimsMap] = useState<Record<string, DimensionDef[]>>({});
  const [modelConfig, setModelConfig] = useState<ModelConfig>(DEFAULT_MODEL_CONFIG);
  const [personalProfile, setPersonalProfile] = useState<PersonalProfile | null>(null);
  const [serverStatus, setServerStatus] = useState<ServerLlmStatus>({
    serverConfigured: false,
    serverModel: null,
    providerLabel: null,
    quota: null,
  });
  const [statusLoaded, setStatusLoaded] = useState(false);

  // Form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [monetization, setMonetization] = useState("");
  const [stage, setStage] = useState<IdeaStage>("idea");
  const [selectedExampleId, setSelectedExampleId] = useState<string | null>(null);
  const [composerExpanded, setComposerExpanded] = useState(true);

  // Evaluation & UI state
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showKeyHintInError, setShowKeyHintInError] = useState(false);
  const [report, setReport] = useState<EvaluationReport | null>(null);
  const [previewHoverIdx, setPreviewHoverIdx] = useState<number | null>(null);

  // Modals & layout
  const [dimModalOpen, setDimModalOpen] = useState(false);
  const [modelModalOpen, setModelModalOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);

  const resultsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setModelConfig(loadModelConfig());
    setCustomDimsMap(loadCustomDimensions());
    setPersonalProfile(loadPersonalProfile());
    setIsDark(document.documentElement.classList.contains("dark"));

    fetch("/api/status")
      .then((res) => (res.ok ? (res.json() as Promise<ServerLlmStatus>) : null))
      .then((data) => {
        if (data) setServerStatus(data);
      })
      .catch(() => {})
      .finally(() => setStatusLoaded(true));
  }, []);

  const currentTemplate = useMemo(() => getTemplateById(templateId), [templateId]);

  const activeDimensions: DimensionDef[] = useMemo(() => {
    const customized = customDimsMap[templateId];
    if (customized && customized.length === 6) {
      return customized;
    }
    return currentTemplate.dimensions;
  }, [customDimsMap, templateId, currentTemplate]);

  const isCustomized = Boolean(customDimsMap[templateId]);

  const previewRadarItems = useMemo(
    () =>
      activeDimensions.map((d, i) => ({
        id: d.id,
        name: d.name,
        score: PREVIEW_SCORES[i % PREVIEW_SCORES.length],
      })),
    [activeDimensions],
  );

  const toggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      saveThemePreference(next ? "dark" : "light");
      return next;
    });
  }, []);

  const handleSaveDimensions = useCallback(
    (dims: DimensionDef[]) => {
      setCustomDimsMap((prev) => {
        const isIdenticalToDefault = dims.every(
          (d, i) =>
            d.name === currentTemplate.dimensions[i].name &&
            d.description === currentTemplate.dimensions[i].description &&
            Math.abs(d.weight - currentTemplate.dimensions[i].weight) < 0.01,
        );
        const next = { ...prev };
        if (isIdenticalToDefault) {
          delete next[templateId];
        } else {
          next[templateId] = dims;
        }
        saveCustomDimensions(next);
        return next;
      });
    },
    [templateId, currentTemplate],
  );

  const handleSaveModelConfig = useCallback((cfg: ModelConfig) => {
    setModelConfig(cfg);
    saveModelConfig(cfg);
  }, []);

  const handleSavePersonalProfile = useCallback((prof: PersonalProfile) => {
    setPersonalProfile(prof);
    savePersonalProfile(prof);
  }, []);

  const handleClearPersonalProfile = useCallback(() => {
    setPersonalProfile(null);
    savePersonalProfile(null);
  }, []);

  const applyExample = useCallback((example: ExampleIdea) => {
    setSelectedExampleId(example.id);
    setTemplateId(example.templateId);
    setTitle(example.title);
    setDescription(example.description);
    setTargetAudience(example.targetAudience);
    setMonetization(example.monetization);
    setStage(example.stage);
    setErrorMsg(null);
    setShowKeyHintInError(false);
    setComposerExpanded(true);
  }, []);

  const runEvaluation = useCallback(async () => {
    const trimmedDesc = description.trim();
    if (trimmedDesc.length < 10) {
      setErrorMsg("请至少输入 10 个字的产品点子描述，或点击上方「灵感示例」一键体验。");
      setShowKeyHintInError(false);
      return;
    }

    setIsEvaluating(true);
    setErrorMsg(null);
    setShowKeyHintInError(false);

    try {
      const res = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idea: {
            title: title.trim(),
            description: trimmedDesc,
            targetAudience: targetAudience.trim(),
            monetization: monetization.trim(),
            stage,
            templateId,
            templateName: isCustomized
              ? `${currentTemplate.name} · 自定义`
              : currentTemplate.name,
            dimensions: activeDimensions,
          },
          modelConfig,
          personalProfile: personalProfile?.enabled ? personalProfile : null,
        }),
      });

      const data = (await res.json()) as {
        report?: EvaluationReport;
        quota?: QuotaSnapshot;
        rateLimited?: boolean;
        code?: string;
        error?: string;
      };

      if (data.quota) {
        setServerStatus((prev) => ({ ...prev, quota: data.quota ?? prev.quota }));
      }

      if (!res.ok || !data.report) {
        setErrorMsg(data.error || "评估失败，请检查输入或模型配置后重试。");
        setShowKeyHintInError(
          Boolean(
            data.rateLimited ||
              data.code === "SERVER_KEY_MISSING" ||
              res.status === 429 ||
              res.status === 503,
          ),
        );
        return;
      }

      setReport(data.report);
      setComposerExpanded(false);

      requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } catch {
      setErrorMsg("网络请求失败，请检查网络连接后重试。");
    } finally {
      setIsEvaluating(false);
    }
  }, [
    description,
    title,
    targetAudience,
    monetization,
    stage,
    templateId,
    isCustomized,
    currentTemplate.name,
    activeDimensions,
    modelConfig,
    personalProfile,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      const key = e.key.toLowerCase();
      if (key === "enter") {
        e.preventDefault();
        if (!isEvaluating && !dimModalOpen && !modelModalOpen && !profileModalOpen) {
          void runEvaluation();
        }
      } else if (key === "e" && !e.shiftKey) {
        e.preventDefault();
        setModelModalOpen(false);
        setProfileModalOpen(false);
        setDimModalOpen((v) => !v);
      } else if (key === "k") {
        e.preventDefault();
        setDimModalOpen(false);
        setProfileModalOpen(false);
        setModelModalOpen((v) => !v);
      } else if (key === "i") {
        e.preventDefault();
        setDimModalOpen(false);
        setModelModalOpen(false);
        setProfileModalOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isEvaluating, dimModalOpen, modelModalOpen, profileModalOpen, runEvaluation]);

  const profileSummary = useMemo(() => {
    if (!personalProfile) return null;
    return formatProfileSummaryLine(personalProfile);
  }, [personalProfile]);

  const engineBadge = useMemo(() => {
    if (modelConfig.mode === "custom" && modelConfig.model) {
      return {
        label: modelConfig.model,
        sub: "自带 API Key · 无每日限额",
        isLive: true,
      };
    }
    if (serverStatus.serverConfigured) {
      const q = serverStatus.quota;
      const quotaSub = q
        ? q.globalExhausted
          ? "全站今日免费额度已满"
          : `今日剩余 ${q.ipRemaining}/${q.ipLimit} 次`
        : "DeepSeek 官方托管";
      return {
        label: `${serverStatus.providerLabel || "DeepSeek"} · ${serverStatus.serverModel || "deepseek-chat"}`,
        sub: quotaSub,
        isLive: true,
      };
    }
    if (!statusLoaded) {
      return {
        label: "DeepSeek · 连接中",
        sub: "正在读取当日配额…",
        isLive: true,
      };
    }
    return {
      label: "DeepSeek 待配置",
      sub: "请在 Cloudflare 写入 Secret",
      isLive: false,
    };
  }, [modelConfig, serverStatus, statusLoaded]);

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between p-4.5">
      <div className="space-y-6">
        {/* Brand Header */}
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5">
            <div className="ink-pill-cta flex h-8.5 w-8.5 items-center justify-center rounded-[12px]">
              <Hexagon className="h-4 w-4 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold tracking-tight text-slate-950 dark:text-white">
                  IdeaRadar
                </span>
                <span className="glass-pill rounded-full px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                  6D
                </span>
              </div>
              <p className="text-[10.5px] text-slate-500/80 dark:text-slate-400">
                AI 创意六维评估台
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="glass-pill flex h-7 w-7 items-center justify-center rounded-full text-slate-500 lg:hidden dark:text-slate-300"
            aria-label="关闭侧边栏"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Tree (Image 5 floating black active pill + frosted white selected sub-pill) */}
        <div className="space-y-2">
          <div className="px-2 text-[11px] font-medium text-slate-400/90 dark:text-slate-500">
            评估框架
          </div>

          <div className="ink-pill-cta flex items-center justify-between rounded-full px-3.5 py-2 text-xs font-medium">
            <span className="flex items-center gap-2">
              <FolderKanban className="h-3.5 w-3.5" />
              六维评分模板
            </span>
            <span className="flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-white/18 px-1.5 text-[10px] font-semibold tabular-nums dark:bg-black/12">
              {TEMPLATE_PRESETS.length}
            </span>
          </div>

          <div className="ml-4 space-y-1.5 border-l border-slate-400/20 pl-3 pt-1 dark:border-white/10">
            {TEMPLATE_PRESETS.map((preset) => {
              const active = preset.id === templateId;
              const hasCustom = Boolean(customDimsMap[preset.id]);
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setTemplateId(preset.id);
                    setMobileMenuOpen(false);
                  }}
                  className={
                    active
                      ? "glass-pill flex w-full items-center justify-between rounded-full px-3.5 py-1.5 text-left text-xs font-semibold text-slate-950 transition dark:text-white"
                      : "flex w-full items-center justify-between rounded-full px-3.5 py-1.5 text-left text-xs font-medium text-slate-500 transition hover:bg-white/50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
                  }
                >
                  <span className="truncate">{preset.name}</span>
                  {hasCustom ? (
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#5B8CFF]"
                      title="已自定义维度"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active 6 Dimensions Glass Chip Box */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-2">
            <span className="text-[11px] font-medium text-slate-400/90 dark:text-slate-500">
              当前六个维度
            </span>
            <button
              type="button"
              onClick={() => {
                setDimModalOpen(true);
                setMobileMenuOpen(false);
              }}
              className="text-[11px] font-medium text-[#4674EB] hover:underline dark:text-[#8FB5FF]"
            >
              编辑
            </button>
          </div>

          <div className="glass-card-soft rounded-[20px] p-2.5">
            <div className="grid grid-cols-2 gap-1.5">
              {activeDimensions.map((dim, idx) => (
                <button
                  key={dim.id}
                  type="button"
                  onClick={() => setDimModalOpen(true)}
                  className="flex items-center gap-1.5 truncate rounded-full bg-white/65 px-2.5 py-1.5 text-left text-[11px] font-medium text-slate-700 transition hover:bg-white hover:shadow-xs dark:bg-white/[0.05] dark:text-slate-200 dark:hover:bg-white/[0.10]"
                  title={`${dim.name}（权重 ${dim.weight}×）：${dim.description}`}
                >
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${DOT_COLORS[idx % DOT_COLORS.length]}`}
                  />
                  <span className="truncate">{dim.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Personal Fit Profile Glass Card in Sidebar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-2">
            <span className="text-[11px] font-medium text-slate-400/90 dark:text-slate-500">
              个人适配度
            </span>
            <span className="flex items-center gap-1">
              <kbd className="keycap rounded-md px-1.5 py-0.5 font-sans text-[10px] text-slate-500 dark:text-slate-300">
                ⌘
              </kbd>
              <kbd className="keycap rounded-md px-1.5 py-0.5 font-sans text-[10px] text-slate-500 dark:text-slate-300">
                I
              </kbd>
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setProfileModalOpen(true);
              setMobileMenuOpen(false);
            }}
            className={
              personalProfile?.enabled
                ? "glass-pastel-violet flex w-full flex-col gap-1.5 rounded-[20px] p-3 text-left transition hover:-translate-y-0.5"
                : "glass-card-soft flex w-full flex-col gap-1 rounded-[20px] p-3 text-left transition hover:-translate-y-0.5"
            }
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                <UserCheck
                  className={`h-3.5 w-3.5 ${
                    personalProfile?.enabled
                      ? "text-[#6A5AE0] dark:text-[#B8AEFF]"
                      : "text-slate-400"
                  }`}
                />
                {personalProfile ? "我的创作者画像" : "填写个人画像"}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  personalProfile?.enabled
                    ? "bg-white/80 text-[#5847D6] dark:bg-white/10 dark:text-[#C4BCFF]"
                    : "bg-slate-900/[0.05] text-slate-500 dark:bg-white/[0.08] dark:text-slate-400"
                }`}
              >
                {personalProfile?.enabled
                  ? "已开启"
                  : personalProfile
                    ? "已暂停"
                    : "未设置"}
              </span>
            </div>
            <p className="line-clamp-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-300">
              {profileSummary ?? "点选可用时间、MBTI 与技能树，判断点子多适合现在的你"}
            </p>
          </button>
        </div>

        {/* Tactile Frosted Menu Items + Keycaps (Image 1) */}
        <div className="space-y-1">
          <div className="px-2 pb-1 text-[11px] font-medium text-slate-400/90 dark:text-slate-500">
            工作台工具
          </div>

          <button
            type="button"
            onClick={() => {
              setDimModalOpen(true);
              setMobileMenuOpen(false);
            }}
            className="flex w-full items-center justify-between rounded-2xl px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-white/65 hover:text-slate-950 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] dark:text-slate-300 dark:hover:bg-white/[0.07] dark:hover:text-white"
          >
            <span className="flex items-center gap-2">
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
              自定义维度
            </span>
            <span className="flex items-center gap-1">
              <kbd className="keycap rounded-md px-1.5 py-0.5 font-sans text-[10px] text-slate-500 dark:text-slate-300">
                ⌘
              </kbd>
              <kbd className="keycap rounded-md px-1.5 py-0.5 font-sans text-[10px] text-slate-500 dark:text-slate-300">
                E
              </kbd>
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setModelModalOpen(true);
              setMobileMenuOpen(false);
            }}
            className="flex w-full items-center justify-between rounded-2xl px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-white/65 hover:text-slate-950 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] dark:text-slate-300 dark:hover:bg-white/[0.07] dark:hover:text-white"
          >
            <span className="flex items-center gap-2">
              <Cpu className="h-3.5 w-3.5 text-slate-400" />
              模型与 API
            </span>
            <span className="flex items-center gap-1">
              <kbd className="keycap rounded-md px-1.5 py-0.5 font-sans text-[10px] text-slate-500 dark:text-slate-300">
                ⌘
              </kbd>
              <kbd className="keycap rounded-md px-1.5 py-0.5 font-sans text-[10px] text-slate-500 dark:text-slate-300">
                K
              </kbd>
            </span>
          </button>
        </div>
      </div>

      {/* Sidebar Bottom: Engine Glass Pill & Theme Switch */}
      <div className="mt-6 space-y-2.5 pt-4">
        <div className="glass-divider mb-3 h-px w-full" />

        <button
          type="button"
          onClick={() => {
            setModelModalOpen(true);
            setMobileMenuOpen(false);
          }}
          className="glass-card-soft flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-left transition hover:-translate-y-0.5"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  engineBadge.isLive ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              <span className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                {engineBadge.label}
              </span>
            </div>
            <p className="mt-0.5 truncate pl-3.5 text-[10.5px] text-slate-500 dark:text-slate-400">
              {engineBadge.sub}
            </p>
          </div>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
        </button>

        {/* Segmented Glass Light / Dark Mode Switch */}
        <div className="grid grid-cols-2 gap-1 rounded-full bg-slate-900/[0.045] p-1 dark:bg-white/[0.06]">
          <button
            type="button"
            onClick={() => {
              if (isDark) toggleTheme();
            }}
            className={
              !isDark
                ? "glass-pill flex items-center justify-center gap-1.5 rounded-full py-1.5 text-[11px] font-semibold text-slate-900"
                : "flex items-center justify-center gap-1.5 rounded-full py-1.5 text-[11px] font-medium text-slate-400 transition hover:text-white"
            }
          >
            <Sun className="h-3.5 w-3.5" />
            浅色
          </button>
          <button
            type="button"
            onClick={() => {
              if (!isDark) toggleTheme();
            }}
            className={
              isDark
                ? "glass-pill flex items-center justify-center gap-1.5 rounded-full py-1.5 text-[11px] font-semibold text-white"
                : "flex items-center justify-center gap-1.5 rounded-full py-1.5 text-[11px] font-medium text-slate-500 transition hover:text-slate-900"
            }
          >
            <Moon className="h-3.5 w-3.5" />
            深色
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen p-3 sm:p-5 lg:p-6">
      {/* Detached Floating Glass Layout (Echoing Reference Images 2, 5, 6) */}
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-[1420px] gap-4">
        {/* Desktop Floating Frosted Sidebar */}
        <aside className="glass-sidebar hidden w-[264px] shrink-0 rounded-[28px] lg:block">
          {renderSidebarContent()}
        </aside>

        {/* Mobile Drawer Sidebar */}
        {mobileMenuOpen ? (
          <div
            className="fixed inset-0 z-40 flex bg-slate-900/20 backdrop-blur-md lg:hidden dark:bg-black/60"
            onClick={() => setMobileMenuOpen(false)}
          >
            <aside
              className="frosted-modal h-full w-[280px] max-w-[84vw] rounded-r-[28px]"
              onClick={(e) => e.stopPropagation()}
            >
              {renderSidebarContent()}
            </aside>
          </div>
        ) : null}

        {/* Main Floating Frosted Glass Workspace Shell */}
        <main className="glass-shell relative flex min-w-0 flex-1 flex-col overflow-hidden rounded-[28px]">
          {/* Subtle atmospheric prism light behind the workspace glass (Image 6 signature) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 right-12 h-72 w-96 rounded-full bg-gradient-to-br from-[#709EFF]/24 via-[#8B7BFF]/16 to-cyan-200/18 blur-3xl dark:from-[#5B8CFF]/14 dark:via-[#7C6CF6]/12 dark:to-transparent"
          />

          {/* Top Translucent Header Bar */}
          <header className="relative flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-7">
            <div className="flex items-center gap-2.5 text-xs">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="glass-pill flex h-8 w-8 items-center justify-center rounded-full text-slate-600 lg:hidden dark:text-slate-300"
                aria-label="打开菜单"
              >
                <Menu className="h-4 w-4" />
              </button>

              <span className="font-medium text-slate-400 dark:text-slate-500">
                工作台
              </span>
              <ChevronRight className="h-3.5 w-3.5 text-slate-300 dark:text-slate-600" />
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                <Layers className="h-3.5 w-3.5 text-[#5B8CFF]" />
                {currentTemplate.name}
              </span>
              {isCustomized ? (
                <span className="rounded-full bg-[#5B8CFF]/12 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#3C6AE5] dark:bg-[#5B8CFF]/20 dark:text-[#96BEFF]">
                  已自定义六维
                </span>
              ) : null}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setProfileModalOpen(true)}
                className={
                  personalProfile?.enabled
                    ? "glass-pastel-violet inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#4D3BC8] transition dark:text-[#D1C9FF]"
                    : "glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-slate-700 transition dark:text-slate-200"
                }
              >
                <UserCheck className="h-3.5 w-3.5" />
                <span className="max-w-[130px] truncate">
                  {personalProfile?.enabled && profileSummary
                    ? profileSummary.split(" · ").slice(0, 2).join(" · ")
                    : "个人适配度"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setDimModalOpen(true)}
                className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-slate-700 transition dark:text-slate-200"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                <span>自定义维度</span>
              </button>

              <button
                type="button"
                onClick={() => setModelModalOpen(true)}
                className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-slate-700 transition dark:text-slate-200"
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    engineBadge.isLive ? "bg-emerald-500" : "bg-amber-500"
                  }`}
                />
                <span className="max-w-[145px] truncate">{engineBadge.label}</span>
              </button>
            </div>
          </header>

          <div className="glass-divider h-px w-full" />

          {/* Scrollable Workspace Body */}
          <div className="relative flex-1 space-y-6 overflow-y-auto px-5 py-6 sm:px-7">
            {/* Hero Title Row */}
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl dark:text-white">
                  把你的 AI 点子放上六维雷达
                </h1>
                <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-[13px] dark:text-slate-400">
                  {currentTemplate.tagline}
                </p>
              </div>

              {report ? (
                <button
                  type="button"
                  onClick={() => setComposerExpanded((v) => !v)}
                  className="glass-pill inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium text-slate-700 transition dark:text-slate-200"
                >
                  {composerExpanded ? (
                    <>
                      <ChevronUp className="h-3.5 w-3.5" />
                      收起输入面板
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-3.5 w-3.5" />
                      修改点子 / 评测新点子
                    </>
                  )}
                </button>
              ) : null}
            </div>

            {/* Frosted Idea Input Composer */}
            {composerExpanded ? (
              <section className="glass-panel space-y-4.5 rounded-[26px] p-4.5 sm:p-5.5">
                {/* Kintsugi-Style Frosted Folder Example Grid (Reference Image 2) */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between px-0.5">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      <Wand2 className="h-3.5 w-3.5 text-[#5B8CFF]" />
                      一键填入灵感示例
                    </span>
                    <span className="text-[11px] text-slate-400 dark:text-slate-500">
                      点击卡片即可体验真实大模型评分
                    </span>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    {EXAMPLE_IDEAS.map((ex) => {
                      const active = selectedExampleId === ex.id;
                      return (
                        <button
                          key={ex.id}
                          type="button"
                          onClick={() => applyExample(ex)}
                          className={
                            active
                              ? "periwinkle-card group relative overflow-hidden rounded-[22px] p-4 text-left text-white transition"
                              : "glass-card-soft group relative overflow-hidden rounded-[22px] p-4 text-left transition hover:-translate-y-0.5"
                          }
                        >
                          {/* Subtle layered folder-tab visual sheen (Image 2 folder feel) */}
                          <div
                            aria-hidden="true"
                            className={`mb-2.5 flex items-center justify-between`}
                          >
                            <span
                              className={
                                active
                                  ? "rounded-full bg-white/22 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs"
                                  : "rounded-full bg-slate-900/[0.045] px-2.5 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-white/[0.08] dark:text-slate-300"
                              }
                            >
                              {ex.tag}
                            </span>
                            <span
                              className={`h-1.5 w-8 rounded-full ${
                                active
                                  ? "bg-white/35"
                                  : "bg-slate-900/[0.06] dark:bg-white/10"
                              }`}
                            />
                          </div>

                          <div
                            className={`line-clamp-1 text-xs font-semibold ${
                              active ? "text-white" : "text-slate-900 dark:text-white"
                            }`}
                          >
                            {ex.title}
                          </div>
                          <p
                            className={`mt-1.5 line-clamp-2 text-[11px] leading-relaxed ${
                              active
                                ? "text-white/85"
                                : "text-slate-500 dark:text-slate-400"
                            }`}
                          >
                            {ex.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Inner Translucent Composer Surface (Zero Hard Wire Border) */}
                <div className="glass-card-soft space-y-3.5 rounded-[22px] p-4.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <input
                      type="text"
                      maxLength={80}
                      value={title}
                      onChange={(e) => {
                        setTitle(e.target.value);
                        setSelectedExampleId(null);
                      }}
                      placeholder="给你的点子起个名字（选填，例如：播客灵感转小红书图文）"
                      className="min-w-[220px] flex-1 bg-transparent text-sm font-semibold text-slate-950 placeholder:font-normal placeholder:text-slate-400 outline-none dark:text-white dark:placeholder:text-slate-500"
                    />

                    {/* Stage pill bar (Black active pill like Image 3) */}
                    <div className="flex items-center gap-1 rounded-full bg-slate-900/[0.045] p-1 dark:bg-white/[0.06]">
                      {STAGE_OPTIONS.map((opt) => {
                        const active = stage === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setStage(opt.value)}
                            className={
                              active
                                ? "ink-pill-cta rounded-full px-3 py-1 text-[11px] font-semibold"
                                : "rounded-full px-3 py-1 text-[11px] font-medium text-slate-500 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                            }
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="glass-divider h-px w-full" />

                  <div className="relative">
                    <textarea
                      rows={4}
                      maxLength={1500}
                      value={description}
                      onChange={(e) => {
                        setDescription(e.target.value);
                        setSelectedExampleId(null);
                        if (errorMsg) setErrorMsg(null);
                      }}
                      placeholder="详细描述你的产品点子：它帮谁解决什么具体痛点？AI 在核心体验中负责什么？用户最终会拿到什么交付物？描述越具体，六维评分和建议越犀利……"
                      className="w-full resize-y bg-transparent pb-4 text-[13.5px] leading-relaxed text-slate-800 placeholder:text-slate-400 outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
                    />
                    <span className="pointer-events-none absolute right-5 bottom-0.5 text-[10.5px] text-slate-400 tabular-nums dark:text-slate-500">
                      {description.length} / 1500
                    </span>
                  </div>

                  {/* Soft Misty Pill Inputs (Image 6 style) */}
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <input
                      type="text"
                      maxLength={160}
                      value={targetAudience}
                      onChange={(e) => setTargetAudience(e.target.value)}
                      placeholder="目标用户（选填，如：中文知识博主、独立游戏开发者）"
                      className="glass-input rounded-full px-4 py-2 text-xs text-slate-800 placeholder:text-slate-400 outline-none dark:text-slate-200 dark:placeholder:text-slate-500"
                    />
                    <input
                      type="text"
                      maxLength={160}
                      value={monetization}
                      onChange={(e) => setMonetization(e.target.value)}
                      placeholder="变现设想（选填，如：39元/月订阅、按次点数包）"
                      className="glass-input rounded-full px-4 py-2 text-xs text-slate-800 placeholder:text-slate-400 outline-none dark:text-slate-200 dark:placeholder:text-slate-500"
                    />
                  </div>

                  {/* Error alert */}
                  {errorMsg ? (
                    <div className="glass-pastel-rose flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-200">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-300" />
                        <span>{errorMsg}</span>
                      </div>
                      {showKeyHintInError ? (
                        <button
                          type="button"
                          onClick={() => setModelModalOpen(true)}
                          className="ink-pill-cta shrink-0 rounded-full px-3.5 py-1 text-[11px] font-semibold"
                        >
                          配置自己的 API Key →
                        </button>
                      ) : null}
                    </div>
                  ) : null}

                  {/* Composer Action Footer */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {activeDimensions.map((d, idx) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => setDimModalOpen(true)}
                          className="glass-pill inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
                          title="点击自定义该维度"
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${DOT_COLORS[idx % DOT_COLORS.length]}`}
                          />
                          {d.name}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      disabled={isEvaluating}
                      onClick={() => void runEvaluation()}
                      className="ink-pill-cta inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-65"
                    >
                      {isEvaluating ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          正在深度拆解六维得分...
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3.5 w-3.5 text-[#86ADFF] dark:text-[#5B8CFF]" />
                          开始六维评估
                          <span className="ml-0.5 hidden items-center gap-0.5 rounded-md bg-white/15 px-1.5 py-0.5 text-[10px] font-medium text-white/85 sm:inline-flex dark:bg-slate-900/12 dark:text-slate-800">
                            ⌘↵
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </section>
            ) : null}

            {/* Results / Loading / Live Frosted Preview */}
            <div ref={resultsRef}>
              {isEvaluating ? (
                <div className="glass-panel rounded-[26px] p-10 text-center">
                  <div className="glass-pill mx-auto flex h-12 w-12 items-center justify-center rounded-2xl text-[#5B8CFF]">
                    <Loader2 className="h-6 w-6 animate-spin" />
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-slate-900 dark:text-white">
                    正在从六个维度为你的点子打分并生成建议...
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    当前使用：{engineBadge.label} · 评估模板：{currentTemplate.name}
                  </p>
                  <div className="mx-auto mt-5 flex max-w-md flex-wrap justify-center gap-2">
                    {activeDimensions.map((d) => (
                      <span
                        key={d.id}
                        className="glass-pill animate-pulse rounded-full px-3 py-1 text-[11px] font-medium text-slate-500 dark:text-slate-300"
                      >
                        分析「{d.name}」
                      </span>
                    ))}
                  </div>
                </div>
              ) : report ? (
                <EvaluationResults
                  report={report}
                  onReEvaluate={() => void runEvaluation()}
                  onOpenSettings={() => setModelModalOpen(true)}
                  onOpenDimensions={() => setDimModalOpen(true)}
                  onOpenProfile={() => setProfileModalOpen(true)}
                  onToggleComposer={() => setComposerExpanded((v) => !v)}
                  isEvaluating={isEvaluating}
                />
              ) : (
                <section className="grid gap-5 xl:grid-cols-12">
                  <div className="glass-panel relative flex flex-col justify-between overflow-hidden rounded-[26px] p-5 xl:col-span-6">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-16 -right-12 h-48 w-48 rounded-full bg-gradient-to-br from-[#6EA2FF]/22 via-[#7C6CF6]/14 to-transparent blur-3xl"
                    />
                    <div className="relative flex items-center justify-between">
                      <div>
                        <span className="text-[10.5px] font-medium tracking-wider text-slate-400 uppercase dark:text-slate-500">
                          Radar Preview
                        </span>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                          当前评估雷达维度预览
                        </h3>
                      </div>
                      <span className="glass-pill rounded-full px-3 py-1 text-[11px] font-medium text-slate-500 dark:text-slate-300">
                        待输入点子
                      </span>
                    </div>

                    <div className="relative my-2">
                      <RadarChart
                        items={previewRadarItems}
                        activeIndex={previewHoverIdx}
                        onSelectIndex={setPreviewHoverIdx}
                        showBaseline={false}
                        isPreview
                      />
                    </div>

                    <p className="relative text-center text-xs text-slate-400 dark:text-slate-500">
                      切换左侧模板或点击「自定义维度」，雷达图轴线将实时同步更新
                    </p>
                  </div>

                  <div className="glass-panel rounded-[26px] p-5 xl:col-span-6">
                    <div className="mb-3.5 flex items-center justify-between">
                      <div>
                        <span className="text-[10.5px] font-medium tracking-wider text-slate-400 uppercase dark:text-slate-500">
                          Evaluation Rubric
                        </span>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                          「{currentTemplate.name}」评判标准
                        </h3>
                      </div>

                      <button
                        type="button"
                        onClick={() => setDimModalOpen(true)}
                        className="glass-pill rounded-full px-3.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:text-[#4D7CFF] dark:text-slate-200"
                      >
                        自定义维度
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      {activeDimensions.map((dim, idx) => {
                        const hovered = previewHoverIdx === idx;
                        return (
                          <div
                            key={dim.id}
                            onMouseEnter={() => setPreviewHoverIdx(idx)}
                            onMouseLeave={() => setPreviewHoverIdx(null)}
                            className={`glass-card-soft rounded-2xl px-4 py-2.5 transition ${
                              hovered ? "-translate-y-0.5 ring-2 ring-[#5B8CFF]/25" : ""
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                                <span
                                  className={`h-2 w-2 rounded-full ${DOT_COLORS[idx % DOT_COLORS.length]}`}
                                />
                                {dim.name}
                              </span>
                              <span className="glass-pill rounded-full px-2.5 py-0.5 text-[10.5px] font-medium text-slate-500 tabular-nums dark:text-slate-300">
                                权重 {dim.weight}×
                              </span>
                            </div>
                            <p className="mt-1 pl-4 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                              {dim.description}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </section>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* Modals */}
      <DimensionEditorModal
        open={dimModalOpen}
        templateName={currentTemplate.name}
        dimensions={activeDimensions}
        defaultDimensions={currentTemplate.dimensions}
        onClose={() => setDimModalOpen(false)}
        onSave={handleSaveDimensions}
      />

      <ModelSettingsModal
        open={modelModalOpen}
        config={modelConfig}
        serverStatus={serverStatus}
        onClose={() => setModelModalOpen(false)}
        onSave={handleSaveModelConfig}
      />

      <PersonalProfileModal
        open={profileModalOpen}
        profile={personalProfile}
        onClose={() => setProfileModalOpen(false)}
        onSave={handleSavePersonalProfile}
        onClear={handleClearPersonalProfile}
      />
    </div>
  );
}
