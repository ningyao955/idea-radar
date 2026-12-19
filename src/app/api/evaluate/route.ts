import { NextResponse } from "next/server";
import { z } from "zod";
import { runDemoEvaluation, runLlmEvaluation } from "@/lib/evaluator";
import { PROVIDER_PRESETS } from "@/lib/presets";
import { IdeaInputSchema, ModelConfigSchema } from "@/types/evaluation";

const EvaluateRequestSchema = z.object({
  idea: IdeaInputSchema,
  modelConfig: ModelConfigSchema.optional(),
});

function getProviderLabel(providerId: string): string {
  const preset = PROVIDER_PRESETS.find((p) => p.id === providerId);
  return preset ? preset.name : "自定义大模型";
}

export async function POST(request: Request) {
  try {
    const rawBody: unknown = await request.json();
    const parsed = EvaluateRequestSchema.safeParse(rawBody);

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message ?? "请求参数不完整";
      return NextResponse.json(
        { error: firstIssue, details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { idea, modelConfig } = parsed.data;
    const mode = modelConfig?.mode ?? "demo";

    // 1. User-configured custom API endpoint / key
    if (mode === "custom") {
      const baseUrl = modelConfig?.baseUrl?.trim() || "";
      const model = modelConfig?.model?.trim() || "";
      const apiKey = modelConfig?.apiKey?.trim() || "";

      if (!baseUrl || !model) {
        return NextResponse.json(
          { error: "请先在「模型设置」中填写完整的 Base URL 和模型名称。" },
          { status: 400 },
        );
      }

      const report = await runLlmEvaluation(idea, {
        baseUrl,
        apiKey,
        model,
        providerLabel: getProviderLabel(modelConfig?.provider ?? "custom"),
      });

      return NextResponse.json({ report });
    }

    // 2. Server-side .env.local configured LLM
    if (mode === "server") {
      const serverApiKey = process.env.LLM_API_KEY?.trim() || "";
      const serverBaseUrl =
        process.env.LLM_BASE_URL?.trim() || "https://api.deepseek.com/v1";
      const serverModel = process.env.LLM_MODEL?.trim() || "deepseek-chat";

      if (!serverApiKey) {
        return NextResponse.json(
          {
            error:
              "服务端尚未配置 LLM_API_KEY，请在 .env.local 中配置，或切换为自定义模型 / 智能演示模式。",
          },
          { status: 400 },
        );
      }

      const report = await runLlmEvaluation(idea, {
        baseUrl: serverBaseUrl,
        apiKey: serverApiKey,
        model: serverModel,
        providerLabel: "服务端默认模型",
      });

      return NextResponse.json({ report });
    }

    // 3. Built-in Smart Demo Mode (zero-key instant experience)
    await new Promise((resolve) => setTimeout(resolve, 520));
    const report = runDemoEvaluation(idea);
    return NextResponse.json({ report });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.name === "AbortError"
          ? "大模型响应超时（超过 55 秒），请稍后重试或切换更快的模型。"
          : error.message
        : "评估服务发生未知错误，请稍后重试。";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
