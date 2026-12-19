import { NextResponse } from "next/server";
import { z } from "zod";
import { normalizeChatEndpoint } from "@/lib/evaluator";

const TestConnectionSchema = z.object({
  baseUrl: z.string().trim().min(4, "请输入有效的 Base URL"),
  apiKey: z.string().trim().optional().default(""),
  model: z.string().trim().min(1, "请输入模型名称"),
});

export async function POST(request: Request) {
  const startedAt = Date.now();
  try {
    const body: unknown = await request.json();
    const parsed = TestConnectionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? "参数无效" },
        { status: 400 },
      );
    }

    const { baseUrl, apiKey, model } = parsed.data;
    const endpoint = normalizeChatEndpoint(baseUrl);

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (apiKey) {
      headers.Authorization = `Bearer ${apiKey}`;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 18_000);

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          model,
          max_tokens: 16,
          temperature: 0,
          messages: [{ role: "user", content: "Reply with OK only." }],
        }),
      });

      const latencyMs = Date.now() - startedAt;

      if (!response.ok) {
        const errText = await response.text().catch(() => "");
        return NextResponse.json(
          {
            ok: false,
            latencyMs,
            error: `HTTP ${response.status}: ${errText.slice(0, 180) || response.statusText}`,
          },
          { status: 200 },
        );
      }

      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };

      const reply = data.choices?.[0]?.message?.content?.trim() || "OK";
      return NextResponse.json({
        ok: true,
        latencyMs,
        reply: reply.slice(0, 40),
      });
    } finally {
      clearTimeout(timer);
    }
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        latencyMs: Date.now() - startedAt,
        error:
          error instanceof Error
            ? error.name === "AbortError"
              ? "连接超时（18秒），请检查 Base URL 或网络代理"
              : error.message
            : "连通性测试失败",
      },
      { status: 200 },
    );
  }
}
