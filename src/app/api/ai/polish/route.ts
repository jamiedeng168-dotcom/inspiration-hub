import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { validatePolishBody } from "@/lib/validate";

const DEEPSEEK_URL = "https://api.deepseek.com/chat/completions";
const TIMEOUT_MS = 15000;

const STYLE_PROMPTS: Record<string, string> = {
  正式: "请把下面的文案改写为正式、专业的商务风格，保留核心信息：",
  活泼: "请把下面的文案改写为活泼、有网感的社交媒体风格，可适当加 emoji：",
  精简: "请把下面的文案精简到一句话以内，只保留最核心的表达：",
};

const FALLBACK_TEXT =
  "AI 服务暂时不可用（可能超时或额度不足），请稍后重试，或先保存原文手动修改。";

/** POST /api/ai/polish —— DeepSeek 润色，超时/失败自动降级 */
export async function POST(req: Request) {
  const user = getCurrentUser(req);
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const check = validatePolishBody(body);
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: 400 });

  const { content, style } = check.value;
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    // 未配置 Key：走降级路径（不伪造 AI 结果）
    return NextResponse.json({ result: FALLBACK_TEXT, degraded: true }, { status: 503 });
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const resp = await fetch(DEEPSEEK_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: [
          { role: "system", content: "你是文案润色助手，只输出改写结果，不要解释。" },
          { role: "user", content: STYLE_PROMPTS[style] + "\n\n" + content },
        ],
        max_tokens: 512,
      }),
      signal: controller.signal,
    });
    if (!resp.ok) {
      return NextResponse.json({ result: FALLBACK_TEXT, degraded: true }, { status: 503 });
    }
    const data = (await resp.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const result = data.choices?.[0]?.message?.content?.trim();
    if (!result) {
      return NextResponse.json({ result: FALLBACK_TEXT, degraded: true }, { status: 503 });
    }
    return NextResponse.json({ result, degraded: false });
  } catch (err) {
    // 网络错误或超时（AbortError）：降级，不向上抛 500
    console.error(
      `[ai/polish] degraded: ${err instanceof Error ? err.name : "unknown"}`
    );
    return NextResponse.json({ result: FALLBACK_TEXT, degraded: true }, { status: 503 });
  } finally {
    clearTimeout(timer);
  }
}
