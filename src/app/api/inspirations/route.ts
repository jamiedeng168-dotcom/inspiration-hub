import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { validateInspirationBody } from "@/lib/validate";

/** GET /api/inspirations?keyword=&tag= —— 本人卡片列表（ updatedAt 倒序） */
export async function GET(req: Request) {
  const user = getCurrentUser(req);
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const keyword = (searchParams.get("keyword") || "").trim();
  const tag = (searchParams.get("tag") || "").trim();

  const items = await prisma.inspiration.findMany({
    where: {
      userId: user.userId,
      ...(tag && tag !== "全部" ? { tag } : {}),
      ...(keyword
        ? { OR: [{ title: { contains: keyword } }, { content: { contains: keyword } }] }
        : {}),
    },
    orderBy: { updatedAt: "desc" },
  });
  return NextResponse.json({ items });
}

/** POST /api/inspirations —— 新建卡片 */
export async function POST(req: Request) {
  const user = getCurrentUser(req);
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const check = validateInspirationBody(body);
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: 400 });

  const { title, content, tag } = check.value as { title: string; content: string; tag?: string };
  const created = await prisma.inspiration.create({
    data: { title, content, tag: tag || "未分类", userId: user.userId },
  });
  return NextResponse.json(created, { status: 201 });
}
