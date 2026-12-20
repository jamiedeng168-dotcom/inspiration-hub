import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import type { NextRequest } from "next/server";

const SECRET = process.env.JWT_SECRET || "dev-secret-change-me";

/** 密码哈希 */
export function hashPassword(plain: string): string {
  return bcrypt.hashSync(plain, 10);
}

/** 密码比对 */
export function verifyPassword(plain: string, hash: string): boolean {
  return bcrypt.compareSync(plain, hash);
}

/** 签发 JWT */
export function signToken(userId: number, username: string): string {
  return jwt.sign({ userId, username }, SECRET, { expiresIn: "7d" });
}

/** 校验 JWT，失败返回 null */
export function verifyToken(token: string): { userId: number; username: string } | null {
  try {
    const payload = jwt.verify(token, SECRET) as { userId: number; username: string };
    return payload ?? null;
  } catch {
    return null;
  }
}

/** 从请求 Cookie 中解析当前登录用户；未登录返回 null（纯 Request 驱动，便于测试） */
export function getCurrentUser(req: NextRequest | Request): { userId: number; username: string } | null {
  const cookieHeader = req.headers.get("cookie") || "";
  const match = cookieHeader.match(/(?:^|;\s*)token=([^;]+)/);
  if (!match) return null;
  return verifyToken(decodeURIComponent(match[1]));
}
