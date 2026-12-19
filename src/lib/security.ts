import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { QuotaSnapshot } from "@/types/evaluation";

const MAX_BODY_BYTES = 16 * 1024; // 16 KB hard payload cap
const DEFAULT_IP_DAILY_LIMIT = 10;
const DEFAULT_GLOBAL_DAILY_LIMIT = 200;
const KV_TTL_SECONDS = 90_000; // 25h auto-expiry for daily keys

export interface RuntimeEnvInfo {
  cfEnv: Partial<CloudflareEnv> | null;
  isCloudflare: boolean;
  serverApiKey: string;
  serverBaseUrl: string;
  serverModel: string;
  ipDailyLimit: number;
  globalDailyLimit: number;
  allowedOrigins: string[];
}

function parsePositiveInt(raw: string | undefined, fallback: number, max: number): number {
  const num = Number.parseInt((raw ?? "").trim(), 10);
  if (!Number.isFinite(num) || num < 1) return fallback;
  return Math.min(max, num);
}

export async function getRuntimeEnv(): Promise<RuntimeEnvInfo> {
  let cfEnv: Partial<CloudflareEnv> | null = null;
  let isCloudflare = false;

  try {
    const ctx = await getCloudflareContext({ async: true });
    if (ctx?.env) {
      cfEnv = ctx.env;
      isCloudflare = Boolean(ctx.env.RATE_LIMIT_KV || ctx.env.EVAL_IP_BURST_LIMITER);
    }
  } catch {
    // Local Next.js dev server without OpenNext proxy falls back to process.env
    cfEnv = null;
  }

  const serverApiKey = (cfEnv?.LLM_API_KEY ?? process.env.LLM_API_KEY ?? "").trim();
  const serverBaseUrl = (
    cfEnv?.LLM_BASE_URL ??
    process.env.LLM_BASE_URL ??
    "https://api.deepseek.com/v1"
  ).trim();
  const serverModel = (
    cfEnv?.LLM_MODEL ??
    process.env.LLM_MODEL ??
    "deepseek-chat"
  ).trim();

  const ipDailyLimit = parsePositiveInt(
    cfEnv?.RATE_LIMIT_IP_DAILY ?? process.env.RATE_LIMIT_IP_DAILY,
    DEFAULT_IP_DAILY_LIMIT,
    500,
  );
  const globalDailyLimit = parsePositiveInt(
    cfEnv?.RATE_LIMIT_GLOBAL_DAILY ?? process.env.RATE_LIMIT_GLOBAL_DAILY,
    DEFAULT_GLOBAL_DAILY_LIMIT,
    10_000,
  );

  const allowedRaw = (cfEnv?.ALLOWED_ORIGINS ?? process.env.ALLOWED_ORIGINS ?? "").trim();
  const allowedOrigins = allowedRaw
    ? allowedRaw
        .split(",")
        .map((s) => s.trim().replace(/\/+$/, ""))
        .filter(Boolean)
    : [];

  return {
    cfEnv,
    isCloudflare,
    serverApiKey,
    serverBaseUrl,
    serverModel,
    ipDailyLimit,
    globalDailyLimit,
    allowedOrigins,
  };
}

/**
 * Returns current Beijing (UTC+8) date key YYYY-MM-DD and exact reset timestamp.
 */
export function getBeijingDayWindow(now = new Date()): {
  dayKey: string;
  resetAt: string;
  secondsUntilReset: number;
} {
  const offsetMs = 8 * 60 * 60 * 1000;
  const bjNow = new Date(now.getTime() + offsetMs);
  const year = bjNow.getUTCFullYear();
  const month = String(bjNow.getUTCMonth() + 1).padStart(2, "0");
  const day = String(bjNow.getUTCDate()).padStart(2, "0");
  const dayKey = `${year}-${month}-${day}`;

  const nextMidnightUtcMs =
    Date.UTC(year, bjNow.getUTCMonth(), bjNow.getUTCDate() + 1, 0, 0, 0) - offsetMs;
  const secondsUntilReset = Math.max(
    60,
    Math.ceil((nextMidnightUtcMs - now.getTime()) / 1000),
  );

  return {
    dayKey,
    resetAt: new Date(nextMidnightUtcMs).toISOString(),
    secondsUntilReset,
  };
}

export function extractClientIp(request: Request): string {
  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;

  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwarded) return forwarded;

  return "local-dev";
}

export async function hashIdentifier(raw: string): Promise<string> {
  const data = new TextEncoder().encode(`idea-radar-rl:${raw}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  const bytes = new Uint8Array(digest);
  let hex = "";
  for (let i = 0; i < 8; i++) {
    hex += bytes[i].toString(16).padStart(2, "0");
  }
  return hex;
}

export function checkPayloadSize(request: Request): { ok: true } | { ok: false; error: string } {
  const lenHeader = request.headers.get("content-length");
  if (lenHeader) {
    const bytes = Number.parseInt(lenHeader, 10);
    if (Number.isFinite(bytes) && bytes > MAX_BODY_BYTES) {
      return { ok: false, error: "请求体过大，请精简输入内容后重试。" };
    }
  }
  return { ok: true };
}

/**
 * Blocks cross-origin hotlinking and raw script scraping against the owner's DeepSeek API key.
 */
export function verifySameOriginRequest(
  request: Request,
  envInfo: RuntimeEnvInfo,
): { ok: true } | { ok: false; error: string } {
  let requestOrigin = "";
  try {
    requestOrigin = new URL(request.url).origin;
  } catch {
    return { ok: false, error: "非法请求来源。" };
  }

  const isLocalhost =
    requestOrigin.startsWith("http://localhost") ||
    requestOrigin.startsWith("http://127.0.0.1");

  const allowedSet = new Set<string>([requestOrigin, ...envInfo.allowedOrigins]);

  const originHeader = request.headers.get("origin")?.trim().replace(/\/+$/, "");
  const refererHeader = request.headers.get("referer")?.trim();
  const fetchSite = request.headers.get("sec-fetch-site")?.trim().toLowerCase();

  if (originHeader) {
    if (!allowedSet.has(originHeader)) {
      return { ok: false, error: "仅允许从本站页面发起评估请求。" };
    }
    return { ok: true };
  }

  if (refererHeader) {
    try {
      const refOrigin = new URL(refererHeader).origin;
      if (allowedSet.has(refOrigin)) {
        return { ok: true };
      }
    } catch {
      // Invalid referer falls through
    }
    return { ok: false, error: "来源校验未通过，请从本站页面正常访问。" };
  }

  // On Cloudflare production, block headless/script requests with no Origin/Referer
  if (envInfo.isCloudflare && !isLocalhost && fetchSite !== "same-origin") {
    return {
      ok: false,
      error: "请通过浏览器正常访问本站发起评估，禁止外部脚本直接调用接口。",
    };
  }

  return { ok: true };
}

/**
 * Prevents SSRF abuse when users supply a custom OpenAI-compatible Base URL.
 */
export function validateCustomBaseUrl(
  rawUrl: string,
  isCloudflare: boolean,
): { ok: true } | { ok: false; error: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, error: "Base URL 格式无效，请输入完整的 https:// 接口地址。" };
  }

  const protocol = parsed.protocol.toLowerCase();
  const host = parsed.hostname.toLowerCase();

  if (protocol !== "https:" && protocol !== "http:") {
    return { ok: false, error: "仅支持 http 或 https 协议的大模型接口地址。" };
  }

  if (isCloudflare) {
    if (protocol !== "https:") {
      return { ok: false, error: "线上环境仅支持 HTTPS 加密接口地址。" };
    }

    const blockedHost =
      host === "localhost" ||
      host === "0.0.0.0" ||
      host === "::1" ||
      host === "[::1]" ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host);

    if (blockedHost) {
      return { ok: false, error: "不允许访问内网或本地回环地址，请填公网大模型 API 地址。" };
    }
  }

  return { ok: true };
}

export async function checkConnectionTestLimit(
  request: Request,
  envInfo: RuntimeEnvInfo,
): Promise<{ ok: true } | { ok: false; retryAfter: number; error: string }> {
  const limiter = envInfo.cfEnv?.TEST_CONN_LIMITER;
  if (!limiter) return { ok: true };

  const ipHash = await hashIdentifier(extractClientIp(request));
  const { success } = await limiter.limit({ key: `test:${ipHash}` });
  if (!success) {
    return {
      ok: false,
      retryAfter: 60,
      error: "连通性测试过于频繁，请 1 分钟后再试。",
    };
  }
  return { ok: true };
}

export async function checkCustomByokBurstLimit(
  request: Request,
  envInfo: RuntimeEnvInfo,
): Promise<{ ok: true } | { ok: false; retryAfter: number; error: string }> {
  const limiter = envInfo.cfEnv?.TEST_CONN_LIMITER;
  if (!limiter) return { ok: true };

  const ipHash = await hashIdentifier(extractClientIp(request));
  const { success } = await limiter.limit({ key: `byok:${ipHash}` });
  if (!success) {
    return {
      ok: false,
      retryAfter: 60,
      error: "请求过于频繁，请稍等片刻再试。",
    };
  }
  return { ok: true };
}

export async function peekServerQuota(
  request: Request,
  envInfo: RuntimeEnvInfo,
): Promise<QuotaSnapshot> {
  const { dayKey, resetAt } = getBeijingDayWindow();
  const kv = envInfo.cfEnv?.RATE_LIMIT_KV;

  if (!kv) {
    return {
      ipLimit: envInfo.ipDailyLimit,
      ipUsed: 0,
      ipRemaining: envInfo.ipDailyLimit,
      globalExhausted: false,
      resetAt,
    };
  }

  const ipHash = await hashIdentifier(extractClientIp(request));
  const ipKey = `rl:v1:ip:${dayKey}:${ipHash}`;
  const globalKey = `rl:v1:global:${dayKey}`;

  const [ipRaw, globalRaw] = await Promise.all([kv.get(ipKey), kv.get(globalKey)]);
  const ipUsed = Number.parseInt(ipRaw ?? "0", 10) || 0;
  const globalUsed = Number.parseInt(globalRaw ?? "0", 10) || 0;

  return {
    ipLimit: envInfo.ipDailyLimit,
    ipUsed,
    ipRemaining: Math.max(0, envInfo.ipDailyLimit - ipUsed),
    globalExhausted: globalUsed >= envInfo.globalDailyLimit,
    resetAt,
  };
}

export type ServerRateLimitDecision =
  | {
      allowed: true;
      ipHash: string;
      quota: QuotaSnapshot;
    }
  | {
      allowed: false;
      ipHash: string;
      reason: "burst_ip" | "burst_global" | "daily_ip" | "daily_global";
      retryAfter: number;
      error: string;
      quota: QuotaSnapshot;
    };

/**
 * Enforces 2-tier rate limits before invoking the owner's DeepSeek API key:
 * 1) Zero-cost native Cloudflare edge burst limiters (per-IP 3/min + global 15/min)
 * 2) KV daily per-IP cap + hard global daily budget circuit breaker
 */
export async function enforceServerRateLimit(
  request: Request,
  envInfo: RuntimeEnvInfo,
): Promise<ServerRateLimitDecision> {
  const ipHash = await hashIdentifier(extractClientIp(request));
  const { dayKey, resetAt, secondsUntilReset } = getBeijingDayWindow();

  // Tier 1: Native Cloudflare edge burst limiters (blocks floods with 0 KV writes)
  if (envInfo.cfEnv?.EVAL_IP_BURST_LIMITER) {
    const ipBurst = await envInfo.cfEnv.EVAL_IP_BURST_LIMITER.limit({
      key: `eval:${ipHash}`,
    });
    if (!ipBurst.success) {
      return {
        allowed: false,
        ipHash,
        reason: "burst_ip",
        retryAfter: 60,
        error:
          "操作太频繁啦（每分钟最多 3 次免费评估），请 1 分钟后再试；或在「模型与 API」填入你自己的 Key 无限制使用。",
        quota: {
          ipLimit: envInfo.ipDailyLimit,
          ipUsed: 0,
          ipRemaining: envInfo.ipDailyLimit,
          globalExhausted: false,
          resetAt,
        },
      };
    }
  }

  if (envInfo.cfEnv?.EVAL_GLOBAL_BURST_LIMITER) {
    const globalBurst = await envInfo.cfEnv.EVAL_GLOBAL_BURST_LIMITER.limit({
      key: "eval:global",
    });
    if (!globalBurst.success) {
      return {
        allowed: false,
        ipHash,
        reason: "burst_global",
        retryAfter: 30,
        error: "当前并发体验人数较多，请 30 秒后再试，或填入你自己的 API Key 直接评估。",
        quota: {
          ipLimit: envInfo.ipDailyLimit,
          ipUsed: 0,
          ipRemaining: envInfo.ipDailyLimit,
          globalExhausted: false,
          resetAt,
        },
      };
    }
  }

  // Tier 2: Cloudflare KV daily per-IP quota & global budget fuse
  const kv = envInfo.cfEnv?.RATE_LIMIT_KV;
  if (!kv) {
    return {
      allowed: true,
      ipHash,
      quota: {
        ipLimit: envInfo.ipDailyLimit,
        ipUsed: 1,
        ipRemaining: Math.max(0, envInfo.ipDailyLimit - 1),
        globalExhausted: false,
        resetAt,
      },
    };
  }

  const ipKey = `rl:v1:ip:${dayKey}:${ipHash}`;
  const globalKey = `rl:v1:global:${dayKey}`;

  const [ipRaw, globalRaw] = await Promise.all([kv.get(ipKey), kv.get(globalKey)]);
  const ipUsed = Number.parseInt(ipRaw ?? "0", 10) || 0;
  const globalUsed = Number.parseInt(globalRaw ?? "0", 10) || 0;

  if (globalUsed >= envInfo.globalDailyLimit) {
    return {
      allowed: false,
      ipHash,
      reason: "daily_global",
      retryAfter: secondsUntilReset,
      error:
        "今日全站 DeepSeek 免费体验总额度已达上限（明日 00:00 自动恢复）。欢迎点击右上角「模型与 API」填入你自己的 API Key 继续评估，不受任何次数限制。",
      quota: {
        ipLimit: envInfo.ipDailyLimit,
        ipUsed,
        ipRemaining: 0,
        globalExhausted: true,
        resetAt,
      },
    };
  }

  if (ipUsed >= envInfo.ipDailyLimit) {
    return {
      allowed: false,
      ipHash,
      reason: "daily_ip",
      retryAfter: secondsUntilReset,
      error: `你今日的免费 DeepSeek 深度评估次数（${envInfo.ipDailyLimit} 次）已用完，明日 00:00 自动重置。如需继续，请点击右上角「模型与 API」填入你自己的 API Key。`,
      quota: {
        ipLimit: envInfo.ipDailyLimit,
        ipUsed,
        ipRemaining: 0,
        globalExhausted: false,
        resetAt,
      },
    };
  }

  const nextIpUsed = ipUsed + 1;
  const nextGlobalUsed = globalUsed + 1;

  await Promise.all([
    kv.put(ipKey, String(nextIpUsed), { expirationTtl: KV_TTL_SECONDS }),
    kv.put(globalKey, String(nextGlobalUsed), { expirationTtl: KV_TTL_SECONDS }),
  ]);

  return {
    allowed: true,
    ipHash,
    quota: {
      ipLimit: envInfo.ipDailyLimit,
      ipUsed: nextIpUsed,
      ipRemaining: Math.max(0, envInfo.ipDailyLimit - nextIpUsed),
      globalExhausted: nextGlobalUsed >= envInfo.globalDailyLimit,
      resetAt,
    },
  };
}
