# 灵感集 Inspiration Hub

为内容创作者提供「灵感收集 → AI 润色 → 分类管理」的轻量 Web 应用。

> Vibe Coding 大模型驱动开发【微】· 综合实训项目（方向：内容创作与媒体）

## 在线访问

- **线上地址**：https://inspiration-hub-55530.app.workbuddy.host/?sharecode=F7DOVWUKNH
- **Git 仓库**：https://github.com/jamiedeng168-dotcom/inspiration-hub
- **演示账号**：`demo / demo123456`
- **健康检查**：`https://inspiration-hub-55530.app.workbuddy.host/api/health?sharecode=F7DOVWUKNH`

## 功能

1. 注册登录（JWT + httpOnly Cookie，密码 bcrypt 哈希）
2. 灵感卡片增删改查，用户间数据隔离
3. 标签分类 + 关键词搜索
4. AI 多风格润色（DeepSeek：正式 / 活泼 / 精简，失败自动降级兜底）

## 技术栈

Next.js 14 (App Router) · Prisma ORM · SQLite · WorkBuddy 应用发布（sites 沙箱） · GitHub Actions · DeepSeek API

## 本地启动

```bash
npm install
cp .env.example .env        # 填入本地配置
npx prisma db push          # 建表（本地可用 SQLite，见 .env.example）
npm run seed                # 写入演示账号与种子数据
npm run dev                 # http://localhost:3000
npm test                    # 运行自动化测试
```

## 部署说明

- **线上运行**：通过 WorkBuddy 应用发布（sites 沙箱，Node 单端口 + SQLite）上线——上传源码后在沙箱执行 `npm install → prisma generate → prisma db push → npm run seed → npm run build`，以 `next start` 监听 `PORT`。分享链接需携带 `sharecode` 访问。
- **CI 质量门**：push / PR 触发 GitHub Actions（`.github/workflows/ci.yml`）：安装依赖 → prisma generate → lint → 测试（9 条）→ 构建；`deploy` job 通过 `needs: ci` 依赖质量门（已内置，配置 `VERCEL_TOKEN` 等 Secrets 后可启用 Vercel 自动部署；本次因 Vercel 手机验证受阻未配置，仅输出跳过提示）。任一步骤失败即阻断。

## 目录约定

```
spec.md      需求规格（先于代码）
AI_LOG.md    Vibe Coding 提示词与迭代记录
prisma/      数据模型与种子数据
src/         应用代码（app/api 接口、app/pages 页面、lib 工具）
tests/       自动化测试
```
