import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { validateAuthBody } from "@/lib/validate";

/** POST /api/auth/register —— 注册 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const check = validateAuthBody(body);
  if (!check.ok) {
    return NextResponse.json({ error: check.error }, { status: 400 });
  }
  const { username, password } = check.value;
  const exists = await prisma.user.findUnique({ where: { username } });
  if (exists) {
    return NextResponse.json({ error: "用户名已被占用" }, { status: 400 });
  }
  await prisma.user.create({
    data: { username, passwordHash: hashPassword(password) },
  });
  return NextResponse.json({ ok: true }, { status: 201 });
}
