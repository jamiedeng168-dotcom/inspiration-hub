import { describe, it, expect, beforeAll } from "vitest";
import { POST as register } from "@/app/api/auth/register/route";
import { POST as login } from "@/app/api/auth/login/route";
import { POST as polish } from "@/app/api/ai/polish/route";
import { GET as health } from "@/app/api/health/route";
import { prisma } from "@/lib/db";

const u = Date.now().toString();
let cookie = "";

function jsonReq(url: string, body: unknown, extraHeaders: Record<string, string> = {}) {
  return new Request(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...extraHeaders },
    body: JSON.stringify(body),
  });
}

beforeAll(async () => {
  await register(
    jsonReq("http://localhost/api/auth/register", { username: `ai_${u}`, password: "pass123456" })
  );
  const loginResp = await login(
    jsonReq("http://localhost/api/auth/login", { username: `ai_${u}`, password: "pass123456" })
  );
  cookie = (loginResp.headers.get("set-cookie") || "").split(";")[0];
});

describe("AI 润色接口兜底（未配置真实 Key 时走降级路径）", () => {
  it("未登录返回 401", async () => {
    const resp = await polish(
      jsonReq("http://localhost/api/ai/polish", { content: "测试", style: "正式" })
    );
    expect(resp.status).toBe(401);
  });

  it("非法风格返回 400", async () => {
    const resp = await polish(
      jsonReq("http://localhost/api/ai/polish", { content: "测试", style: "夸张" }, { cookie })
    );
    expect(resp.status).toBe(400);
  });

  it("AI 服务不可用时返回 503 与降级文案（不抛 500，不伪造 AI 结果）", async () => {
    // 显式模拟“未配置 API Key”的环境，避免本机 .env 中的真实 Key 干扰降级路径测试
    const savedKey = process.env.DEEPSEEK_API_KEY;
    process.env.DEEPSEEK_API_KEY = "";
    try {
      const resp = await polish(
        jsonReq("http://localhost/api/ai/polish", { content: "风把夏天的噪音都吹走了", style: "正式" }, { cookie })
      );
      expect(resp.status).toBe(503);
      const data = (await resp.json()) as { result: string; degraded: boolean };
      expect(data.degraded).toBe(true);
      expect(data.result).toContain("AI 服务暂时不可用");
    } finally {
      process.env.DEEPSEEK_API_KEY = savedKey;
    }
  });
});

describe("健康检查 /health", () => {
  it("返回 200 且数据库连通", async () => {
    const resp = await health(new Request("http://localhost/api/health"));
    expect(resp.status).toBe(200);
    const data = (await resp.json()) as { status: string; db: string };
    expect(data.status).toBe("ok");
    expect(data.db).toBe("up");
  });
});
