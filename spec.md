# 灵感集（Inspiration Hub）需求规格说明书

> spec.md —— Vibe Coding 大模型驱动开发【微】综合实训
> 方向：内容创作与媒体 ｜ 组队：单人（邓佳欣）

## 1. 产品定位

**一句话定位**：为内容创作者提供「灵感收集 → AI 润色 → 分类管理」的轻量 Web 应用。

**目标用户**：公众号作者、短视频文案策划、运营学生——他们经常在写文案时卡壳，灵感散落在备忘录、聊天记录和便签里，需要改稿时找不到、改不好。

**核心痛点**：
1. 灵感碎片化，散落各处，无法统一检索
2. 初稿表达生硬，需要反复人工润色，效率低
3. 缺少按主题/标签归类整理的习惯和工具

## 2. 核心功能与亮点功能

| # | 功能 | 说明 |
|---|------|------|
| 1 | 注册登录（核心） | 用户名+密码注册，JWT 登录态，密码哈希存储 |
| 2 | 灵感卡片 CRUD（核心） | 创建/编辑/删除/查看自己的灵感卡片，用户间数据严格隔离 |
| 3 | 标签分类与搜索（核心） | 按标签筛选 + 关键词搜索（标题与内容匹配） |
| 4 | AI 多风格润色（亮点） | 一键调用 DeepSeek 将草稿改写为「正式/活泼/精简」三种风格，失败/超时自动降级为本地提示文案 |

## 3. 数据模型

```
User
  id            Int      @id @default(autoincrement())
  username      String   @unique
  passwordHash  String
  createdAt     DateTime @default(now())

Inspiration（灵感卡片）
  id            Int      @id @default(autoincrement())
  userId        Int      （外键 → User.id，数据隔离依据）
  title         String
  content       String
  tag           String   @default("未分类")
  style         String   @default("原文")   // 原文/正式/活泼/精简
  polished      Boolean  @default(false)   // 是否经 AI 润色
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
```

## 4. 接口契约

| 方法 | 路径 | 入参 | 出参 | 错误 |
|------|------|------|------|------|
| POST | /api/auth/register | {username, password} | {ok:true} | 400 用户名已占用/参数缺失 |
| POST | /api/auth/login | {username, password} | Set-Cookie: token（httpOnly） | 401 密码错误 |
| POST | /api/auth/logout | — | 清除 cookie | — |
| GET  | /api/inspirations?keyword=&tag= | — | 本人卡片列表（按 updatedAt 倒序） | 401 未登录 |
| POST | /api/inspirations | {title, content, tag} | 新建卡片 | 401 / 400 标题或内容为空 |
| PUT  | /api/inspirations/:id | {title?, content?, tag?} | 更新后卡片 | 401 / 404 非本人或不存在的卡片 |
| DELETE | /api/inspirations/:id | — | {ok:true} | 401 / 404 |
| POST | /api/ai/polish | {content, style} | {result: "润色后文本"} | 503 AI 不可用时返回降级提示文本 |
| GET  | /health | — | {status:"ok", db:"up"} | — |

## 5. 验收标准

1. 未登录访问任何 /api/inspirations* 接口返回 401
2. 用户 A 创建的卡片，用户 B 任何接口均不可见、不可改
3. 关键词搜索命中标题或内容；标签筛选只返回该标签卡片
4. AI 润色在 API Key 失效/超时（>15s）时返回 503 与友好降级文案，页面不崩溃
5. /health 返回 200 且数据库连通
6. 3 条自动化测试在 CI 中稳定通过

## 6. 可验证小任务（Vibe Coding 迭代清单）

| # | 小任务 | 验收方式 | 状态 |
|---|--------|----------|------|
| T1 | Next.js 脚手架 + Prisma schema + 数据库迁移 | 本地 `npm run dev` 起服务，`prisma db push` 生成两张表 | ☐ |
| T2 | 注册登录：bcrypt 哈希 + JWT + httpOnly Cookie | 注册→登录→携带 cookie 访问列表成功；错误密码 401 | ☐ |
| T3 | 灵感卡片 CRUD + 权限隔离 | A/B 两账号互相不可见对方数据；改删仅限本人卡片 | ☐ |
| T4 | 标签筛选 + 关键词搜索 | `?tag=文案&keyword=秋天` 只返回匹配项 | ☐ |
| T5 | AI 润色接口（DeepSeek）+ 失败兜底 | 正常调用返回三风格改写；断网/坏 Key 返回 503 降级文案 | ☐ |
| T6 | 种子数据 + 演示账号 + /health | demo 账号登录即见 6 条种子卡片；/health 返回 ok | ☐ |
| T7 | 404/500 统一错误页 + 输入校验 | 访问不存在路由显示 404 页；空标题提交被拦截 | ☐ |
| T8 | Vercel 部署 + GitHub Actions 流水线 | push 触发 lint+test+build，主分支自动部署，/health 线上可达 | ☐ |

## 7. 非功能约束（安全红线）

- `DEEPSEEK_API_KEY`、`DATABASE_URL`、`JWT_SECRET` 仅存于服务端环境变量，仓库只提供 `.env.example`
- 前端代码、网络响应中不出现任何密钥
- 所有用户输入做长度与类型校验，SQL 注入由 ORM 参数化预防
