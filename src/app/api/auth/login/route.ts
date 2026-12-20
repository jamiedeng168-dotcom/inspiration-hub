import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyPassword, signToken } from "@/lib/auth";
import { validateAuthBody } from "@/lib/validate";

/** POST /api/auth/login —— 登录，签发 httpOnly Cookie */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const check = validateAuthBody(body);
  if (!check.ok) {
    return NextResponse.json({ error: check.error }, { status: 400 });
  }
  const { username, password } = check.value;
  const user = await prisma.user.findUnique({ where: { username } });
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return NextResponse.json({ error: "用户名或密码错误" }, { status: 401 });
  }
  const token = signToken(user.id, user.username);
  const res = NextResponse.json({ ok: true, username: user.username });
  res.cookies.set("token", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7,
    path: "/",
  });
  return res;
}
