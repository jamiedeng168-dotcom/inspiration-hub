# AI_LOG.md —— Vibe Coding 提示词与迭代记录

> 记录与 AI 编程工具的关键交互：每轮给 AI 的提示词（摘要）、AI 输出概要、我的采纳/修改/放弃决策及原因。
> 规则：至少 3 轮迭代 + 至少 1 次被测试捕获的「AI 翻车」证据。

---

## 第 1 轮 —— 项目规格与脚手架

- **时间**：2026-12-20 晚
- **我的提示词（摘要）**：
  > 我要做一个"灵感集"Web 应用（内容创作与媒体方向），技术栈 Next.js 14 + Prisma + PostgreSQL，先帮我产出 spec.md：数据模型（User / Inspiration）、接口契约、验收标准、至少 8 个可验证小任务。要求密钥全部走环境变量。
- **AI 输出概要**：生成完整 spec.md 草稿，含两张表 schema、9 个接口契约、8 个小任务 T1–T8。
- **我的处理**：采纳整体结构；修改了 tag 设计（AI 建议独立 Tag 表多对多，我认为单人轻量应用用字符串字段更简单可控，改为卡片内 tag 字段）；补充 401/404/503 错误码约定。
- **决策原因**：避免过度设计，两张表已覆盖全部需求。

## 第 2 轮 —— 后端接口实现

- **时间**：2026-12-20 晚
- **我的提示词（摘要）**：
  > 按 spec.md 实现 Next.js App Router 后端：注册登录（bcrypt+JWT+httpOnly Cookie）、灵感卡片 CRUD（严格按 userId 隔离，越权一律 404）、标签+关键词查询、DeepSeek 润色接口（15s 超时，失败降级 503，不伪造 AI 结果）、/health 健康检查、统一输入校验。
- **AI 输出概要**：9 个路由文件 + auth/db/validate 三个 lib 模块 + Prisma schema + 种子脚本。
- **我的处理**：采纳主体；要求 AI 修改两处——①越权场景（B 改删 A 的卡片）统一返回 404 而非 403，避免攻击者探测卡片 ID 是否存在；②`getCurrentUser` 改为直接解析 `request.headers.cookie` 而非 `next/headers` 的 `cookies()`，否则脱离 Next 运行时无法做接口级测试。
- **决策原因**：安全上防资源探测；工程上保证可测试性。

## 第 3 轮 —— 前端、测试与 CI

- **时间**：2026-12-20 深夜
- **我的提示词（摘要）**：
  > 实现单页前端（登录/注册切换、卡片网格、搜索+标签筛选、AI 润色按钮+降级提示样式）；编写 vitest 接口测试：①注册登录与 401 ②CRUD+用户隔离+搜索 ③AI 兜底 503 ④/health；再写 GitHub Actions 工作流（push/PR 触发 lint→test→build，主分支追加部署 job，失败即阻断）。
- **AI 输出概要**：page.tsx（客户端组件）、globals.css、3 个测试文件共 9 条用例、ci.yml。
- **我的处理**：采纳结构；润色成功后让 AI 直接回写卡片内容（PUT 更新 content），失败时仅显示降级提示不覆盖原文——这是我自己补充的产品逻辑，AI 初版只弹窗显示结果。
- **决策原因**：润色失败时保留原文更安全，符合"失败不破坏数据"原则。

## 第 4 轮 —— CI 自动部署接线（Render Deploy Hook）

- **时间**：2026-12-21 晚
- **背景**：Vercel 登录被手机号风控封锁，线上先由 WorkBuddy 应用发布（sites 沙箱）上线；随后要把「主分支自动部署」真正接进 CI。
- **我的提示词（摘要）**：
  > Vercel 走不通了，把 GitHub Actions 自动部署改成平台无关方案：用 Render Blueprint（render.yaml，autoDeploy 关掉，只允许 CI 触发）、/api/health 返回 commit、deploy job 在 ci 通过后调 RENDER_DEPLOY_HOOK 触发部署，并轮询 /api/health 直到返回的 commit 等于本次 GITHUB_SHA 才算上线成功。
- **AI 输出概要**：render.yaml（Node 20 / 新加坡免费实例 / 构建与启动命令 / JWT_SECRET 自动生成 / DEEPSEEK_API_KEY 由平台填写）、重写后的 deploy job、/api/health 新增 commit 字段（读 RENDER_GIT_COMMIT）。
- **我的处理**：采纳整体方案，并补充两点要求——①健康检查必须比对 commit，否则部署过程中旧实例仍返回 200 会被误判成「新版本已上线」；②autoDeploy 必须关闭，避免 Render 绕过 CI 质量门直接发布。另把启动命令写成 `prisma db push && npm run seed && next start`，保证实例冷启动时表结构与演示账号自动就绪。
- **决策原因**：Deploy Hook 让部署动作完全发生在 CI 流水线内（ci → deploy 串行，失败阻断），换平台也不用改流水线逻辑；commit 校验让「部署成功」有可验证的客观依据。

---

## AI 翻车记录（被测试 / 构建捕获，共 2 例）

### 翻车 1（被 vitest 捕获）：async 工具函数导致传入 Promise 而非 Request

- **现象**：`npm test` 时 `tests/ai-polish.test.ts` 整套挂起报错 `TypeError: req.json is not a function`，而 auth/inspirations 测试全部通过。
- **排查**：报错栈指向注册路由的 `req.json()`，但同样的写法在别的测试文件里正常。对比后发现 `ai-polish.test.ts` 里的 `jsonReq` 帮助函数被 AI 写成了 `async function`，返回的是 `Promise<Request>`——路由拿到的是 Promise，自然没有 `.json` 方法。
- **修复**：去掉 `async` 关键字，让函数同步返回 `Request`。
- **结论**：测试先行确实能立刻暴露"看起来能跑其实类型错了"的代码；修复后 9/9 通过。

### 翻车 2（被 next build 类型检查捕获）：spread 泛型类型丢失

- **现象**：`npm run build` 报 Prisma 类型错误：`Type '{ userId: number; }' is not assignable to InspirationUncheckedCreateInput`——`data: { ...check.value, userId }` 中 `check.value` 是 `Record<string, string>`，TS 无法推断 spread 后必含 title/content。
- **排查**：校验函数的返回类型标注过宽（`Record<string, string>`），非 partial 分支实际保证 title/content 存在，但类型系统不知道。
- **修复**：在路由层显式解构 `const { title, content, tag } = check.value as {...}` 再传入 `prisma.inspiration.create`。
- **结论**：严格模式 + 构建期类型检查能在上线前拦住这类"运行时碰巧可用"的隐患；修复后 build 通过、测试仍 9/9。
