import { execSync } from "node:child_process";

/** 每次跑测试前重置测试数据库（独立 test.db，不碰开发库） */
export default function setup() {
  execSync("npx prisma db push --force-reset --skip-generate", {
    stdio: "inherit",
    env: {
      ...process.env,
      DATABASE_URL: "file:./tests/test.db",
    },
  });
}
