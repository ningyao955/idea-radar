import { NextResponse } from "next/server";
import { getRuntimeEnv, peekServerQuota } from "@/lib/security";

export const dynamic = "force-dynamic";

function inferProviderLabel(baseUrl: string): string {
  const lower = baseUrl.toLowerCase();
  if (lower.includes("deepseek.com")) return "DeepSeek";
  if (lower.includes("openai.com")) return "OpenAI";
  if (lower.includes("googleapis.com")) return "Google Gemini";
  if (lower.includes("siliconflow")) return "硅基流动";
  if (lower.includes("openrouter")) return "OpenRouter";
  return "官方托管大模型";
}

export async function GET(request: Request) {
  const envInfo = await getRuntimeEnv();
  const serverConfigured = Boolean(envInfo.serverApiKey);
  const quota = serverConfigured ? await peekServerQuota(request, envInfo) : null;

  return NextResponse.json(
    {
      serverConfigured,
      serverModel: serverConfigured ? envInfo.serverModel : null,
      providerLabel: serverConfigured ? inferProviderLabel(envInfo.serverBaseUrl) : null,
      quota,
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
