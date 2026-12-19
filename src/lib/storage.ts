import type { DimensionDef, ModelConfig } from "@/types/evaluation";

const MODEL_CONFIG_KEY = "idea_radar_v1_model_config";
const CUSTOM_DIMS_KEY = "idea_radar_v1_custom_dims";
const THEME_KEY = "idea_radar_v1_theme";

export type ThemePreference = "light" | "dark";

export const DEFAULT_MODEL_CONFIG: ModelConfig = {
  mode: "demo",
  provider: "demo",
  baseUrl: "https://api.deepseek.com/v1",
  apiKey: "",
  model: "deepseek-chat",
};

export function loadModelConfig(): ModelConfig {
  if (typeof window === "undefined") return DEFAULT_MODEL_CONFIG;
  try {
    const raw = window.localStorage.getItem(MODEL_CONFIG_KEY);
    if (!raw) return DEFAULT_MODEL_CONFIG;
    const parsed = JSON.parse(raw) as Partial<ModelConfig>;
    return {
      ...DEFAULT_MODEL_CONFIG,
      ...parsed,
    };
  } catch {
    return DEFAULT_MODEL_CONFIG;
  }
}

export function saveModelConfig(config: ModelConfig): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(MODEL_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // Ignore quota/private-mode storage errors
  }
}

export function loadCustomDimensions(): Record<string, DimensionDef[]> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(CUSTOM_DIMS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, DimensionDef[]>;
  } catch {
    return {};
  }
}

export function saveCustomDimensions(map: Record<string, DimensionDef[]>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CUSTOM_DIMS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

export function saveThemePreference(theme: ThemePreference): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage errors
  }
}

export function getThemeStorageKey(): string {
  return THEME_KEY;
}
