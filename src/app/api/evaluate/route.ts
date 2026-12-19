import { NextResponse } from "next/server";
import { z } from "zod";
import { runLlmEvaluation } from "@/lib/evaluator";
import { PROVIDER_PRESETS } from "@/lib/presets";
import {
  checkCustomByokBurstLimit,
  checkPayloadSize,
  enforceServerRateLimit,
  getRuntimeEnv,
  validateCustomBaseUrl,
  verifySameOriginRequest,
} from "@/lib/security";
import {
  IdeaInputSchema,
  ModelConfigSchema,
  PersonalProfileSchema,
} from "@/types/evaluation";

export const dynamic = "force-dynamic";

const EvaluateRequestSchema = z.object({
  idea: IdeaInputSchema,
  modelConfig: ModelConfigSchema.optional(),
  personalProfile: PersonalProfileSchema.nullable().optional(),
});

function getProviderLabel(providerId: string): string {
  const preset = PROVIDER_PRESETS.find((p) => p.id === providerId);
  return preset ? preset.name : "自定义大模型";
}

function inferServerProviderLabel(baseUrl: string): string {
  if (baseUrl.toLowerCase().includes("deepseek.com")) return "DeepSeek 官方模型";
  return "官方托管模型";
}

export async function POST(request: Request) {
  const startedAt = Date.now();
  const envInfo = await getRuntimeEnv();

  try {
    // 1. Hard payload size limit (16 KB)
    const sizeCheck = checkPayloadSize(request);
    if (!sizeCheck.ok) {
      return NextResponse.json({ error: sizeCheck.error }, { status: 413 });
    }

    // 2. Same-origin verification to prevent cross-site hotlinking & script scraping
    const originCheck = verifySameOriginRequest(request, envInfo);
    if (!originCheck.ok) {
      console.warn(
        JSON.stringify({
          event: "origin_blocked",
          origin: request.headers.get("origin") ?? "none",
          fetchSite: request.headers.get("sec-fetch-site") ?? "none",
        }),
      );
      return NextResponse.json({ error: originCheck.error }, { status: 403 });
    }

    // 3. Parse & validate JSON input
    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json({ error: "请求内容不是合法的 JSON 格式。" }, { status: 400 });
    }

    const parsed = EvaluateRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message ?? "请求参数不完整";
      return NextResponse.json({ error: firstIssue }, { status: 400 });
    }

    const { idea, modelConfig, personalProfile } = parsed.data;
    const mode = modelConfig?.mode ?? "server";
    const activeProfile = personalProfile?.enabled ? personalProfile : null;
    const tokenLimit = activeProfile ? 2300 : 1800;

    // 4. Branch A: Visitor's own API key (BYOK) — zero owner cost
    if (mode === "custom") {
      const burstCheck = await checkCustomByokBurstLimit(request, envInfo);
      if (!burstCheck.ok) {
        return NextResponse.json(
          { error: burstCheck.error, rateLimited: true },
          {
            status: 429,
            headers: { "Retry-After": String(burstCheck.retryAfter) },
          },
        );
      }

      const baseUrl = modelConfig?.baseUrl?.trim() || "";
      const model = modelConfig?.model?.trim() || "";
      const apiKey = modelConfig?.apiKey?.trim() || "";

      if (!baseUrl || !model) {
        return NextResponse.json(
          { error: "请先在「模型与 API」中填写完整的 Base URL 和模型名称。" },
          { status: 400 },
        );
      }

      const urlCheck = validateCustomBaseUrl(baseUrl, envInfo.isCloudflare);
      if (!urlCheck.ok) {
        return NextResponse.json({ error: urlCheck.error }, { status: 400 });
      }

      if (envInfo.isCloudflare && !apiKey) {
        return NextResponse.json(
          { error: "请填写你自己的 API Key，或切回「默认 DeepSeek 托管引擎」。" },
          { status: 400 },
        );
      }

      const report = await runLlmEvaluation(idea, {
        baseUrl,
        apiKey,
        model,
        providerLabel: getProviderLabel(modelConfig?.provider ?? "custom"),
        engineMode: "custom",
        maxTokens: tokenLimit,
        personalProfile: activeProfile,
      });

      console.log(
        JSON.stringify({
          event: "evaluate_ok",
          mode: "custom",
          model,
          latencyMs: Date.now() - startedAt,
        }),
      );

      return NextResponse.json(
        { report },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    // 5. Branch B: Default Server-Hosted DeepSeek (Secret stored ONLY in Cloudflare Secret)
    if (!envInfo.serverApiKey) {
      return NextResponse.json(
        {
          error:
            "服务端尚未配置 DeepSeek Secret（LLM_API_KEY）。站长请在 Cloudflare 配置 Secret，或点击右上角「模型与 API」填入你自己的 API Key。",
          code: "SERVER_KEY_MISSING",
        },
        { status: 503 },
      );
    }

    const rateDecision = await enforceServerRateLimit(request, envInfo);
    if (!rateDecision.allowed) {
      console.warn(
        JSON.stringify({
          event: "rate_limited",
          reason: rateDecision.reason,
          ipHash: rateDecision.ipHash,
        }),
      );

      return NextResponse.json(
        {
          error: rateDecision.error,
          rateLimited: true,
          reason: rateDecision.reason,
          quota: rateDecision.quota,
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(rateDecision.retryAfter),
            "X-RateLimit-Limit": String(rateDecision.quota.ipLimit),
            "X-RateLimit-Remaining": String(rateDecision.quota.ipRemaining),
            "Cache-Control": "no-store",
          },
        },
      );
    }

    const report = await runLlmEvaluation(idea, {
      baseUrl: envInfo.serverBaseUrl,
      apiKey: envInfo.serverApiKey,
      model: envInfo.serverModel,
      providerLabel: inferServerProviderLabel(envInfo.serverBaseUrl),
      engineMode: "server",
      maxTokens: tokenLimit,
      personalProfile: activeProfile,
    });

    console.log(
      JSON.stringify({
        event: "evaluate_ok",
        mode: "server",
        ipHash: rateDecision.ipHash,
        model: envInfo.serverModel,
        latencyMs: Date.now() - startedAt,
        ipRemaining: rateDecision.quota.ipRemaining,
      }),
    );

    return NextResponse.json(
      {
        report,
        quota: rateDecision.quota,
      },
      {
        headers: {
          "X-RateLimit-Limit": String(rateDecision.quota.ipLimit),
          "X-RateLimit-Remaining": String(rateDecision.quota.ipRemaining),
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    const message =
      error instanceof Error
        ? error.name === "AbortError"
          ? "大模型响应超时，请稍后重试。"
          : error.message
        : "评估服务发生未知错误，请稍后重试。";

    console.error(
      JSON.stringify({
        event: "evaluate_error",
        latencyMs: Date.now() - startedAt,
        error: error instanceof Error ? error.name : "unknown",
      }),
    );

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
