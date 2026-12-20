import { NextResponse } from "next/server";

/** POST /api/auth/logout —— 退出登录，清除 Cookie */
export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set("token", "", { httpOnly: true, maxAge: 0, path: "/" });
  return res;
}
