import { NextResponse } from "next/server";

export async function GET() {
  const hasServerKey = Boolean(process.env.LLM_API_KEY?.trim());
  const serverModel = process.env.LLM_MODEL?.trim() || "deepseek-chat";
  const serverBaseUrl = process.env.LLM_BASE_URL?.trim() || "https://api.deepseek.com/v1";

  return NextResponse.json({
    serverConfigured: hasServerKey,
    serverModel: hasServerKey ? serverModel : null,
    serverHost: hasServerKey
      ? (() => {
          try {
            return new URL(serverBaseUrl).host;
          } catch {
            return "custom-endpoint";
          }
        })()
      : null,
  });
}
