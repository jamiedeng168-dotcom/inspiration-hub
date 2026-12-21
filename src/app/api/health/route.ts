import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

/** GET /health —— 健康检查（含数据库连通性） */
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    // commit 用于 CI/CD 部署后校验：轮询到本次提交的 SHA 才算新版本真正上线
    const commit = process.env.RENDER_GIT_COMMIT || process.env.GIT_COMMIT || null;
    return NextResponse.json({
      status: "ok",
      db: "up",
      commit,
      time: new Date().toISOString(),
    });
  } catch (e) {
    console.error("[health] db down:", e instanceof Error ? e.message : e);
    return NextResponse.json({ status: "degraded", db: "down" }, { status: 503 });
  }
}
