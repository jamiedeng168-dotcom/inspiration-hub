import { describe, it, expect } from "vitest";
import { POST as register } from "@/app/api/auth/register/route";
import { POST as login } from "@/app/api/auth/login/route";
import { prisma } from "@/lib/db";

const unique = Date.now().toString();

describe("认证：注册 / 登录", () => {
  it("注册新用户成功，重复用户名被拒绝，错误密码返回 401", async () => {
    // 清场
    await prisma.user.deleteMany({ where: { username: `alice_${unique}` } });

    // 1. 注册成功 201
    const reg = await register(
      new Request("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: `alice_${unique}`, password: "pass123456" }),
      })
    );
    expect(reg.status).toBe(200); // CI 失败演练：故意写错的断言

    // 2. 重复注册 400
    const dup = await register(
      new Request("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: `alice_${unique}`, password: "pass123456" }),
      })
    );
    expect(dup.status).toBe(400);

    // 3. 正确密码登录 200 且签发 httpOnly Cookie
    const ok = await login(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: `alice_${unique}`, password: "pass123456" }),
      })
    );
    expect(ok.status).toBe(200);
    const setCookie = ok.headers.get("set-cookie") || "";
    expect(setCookie).toContain("token=");
    expect(setCookie.toLowerCase()).toContain("httponly");

    // 4. 错误密码 401
    const bad = await login(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: `alice_${unique}`, password: "wrong-pass" }),
      })
    );
    expect(bad.status).toBe(401);
  });
});
