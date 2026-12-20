import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { validateInspirationBody } from "@/lib/validate";

async function findOwnCard(idParam: string, userId: number) {
  const id = Number(idParam);
  if (!Number.isInteger(id)) return null;
  const card = await prisma.inspiration.findUnique({ where: { id } });
  // 不存在或非本人卡片一律按 404 处理，避免越权探测
  if (!card || card.userId !== userId) return null;
  return card;
}

/** PUT /api/inspirations/:id —— 更新本人卡片 */
export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const user = getCurrentUser(req);
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const card = await findOwnCard(params.id, user.userId);
  if (!card) return NextResponse.json({ error: "卡片不存在" }, { status: 404 });

  const body = await req.json().catch(() => null);
  const check = validateInspirationBody(body, true);
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: 400 });

  const updated = await prisma.inspiration.update({
    where: { id: card.id },
    data: check.value,
  });
  return NextResponse.json(updated);
}

/** DELETE /api/inspirations/:id —— 删除本人卡片 */
export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const user = getCurrentUser(req);
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const card = await findOwnCard(params.id, user.userId);
  if (!card) return NextResponse.json({ error: "卡片不存在" }, { status: 404 });

  await prisma.inspiration.delete({ where: { id: card.id } });
  return NextResponse.json({ ok: true });
}
