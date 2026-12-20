import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

/** GET /health —— 健康检查（含数据库连通性） */
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok", db: "up", time: new Date().toISOString() });
  } catch (e) {
    console.error("[health] db down:", e instanceof Error ? e.message : e);
    return NextResponse.json({ status: "degraded", db: "down" }, { status: 503 });
  }
}
