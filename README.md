# 灵感集 Inspiration Hub

为内容创作者提供「灵感收集 → AI 润色 → 分类管理」的轻量 Web 应用。

> Vibe Coding 大模型驱动开发【微】· 综合实训项目（方向：内容创作与媒体）

## 在线访问

- **线上地址**：【部署后填写】
- **Git 仓库**：https://github.com/jamiedeng168-dotcom/inspiration-hub
- **演示账号**：`demo / demo123456`
- **健康检查**：`/health`

## 功能

1. 注册登录（JWT + httpOnly Cookie，密码 bcrypt 哈希）
2. 灵感卡片增删改查，用户间数据隔离
3. 标签分类 + 关键词搜索
4. AI 多风格润色（DeepSeek：正式 / 活泼 / 精简，失败自动降级兜底）

## 技术栈

Next.js 14 (App Router) · Prisma ORM · PostgreSQL · Vercel · GitHub Actions · DeepSeek API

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

主分支（main）push 后由 GitHub Actions 自动执行：安装依赖 → lint → 测试 → 构建 → 部署到 Vercel。流水线任一步骤失败则阻断发布。详见 `.github/workflows/ci.yml`。

## 目录约定

```
spec.md      需求规格（先于代码）
AI_LOG.md    Vibe Coding 提示词与迭代记录
prisma/      数据模型与种子数据
src/         应用代码（app/api 接口、app/pages 页面、lib 工具）
tests/       自动化测试
```
