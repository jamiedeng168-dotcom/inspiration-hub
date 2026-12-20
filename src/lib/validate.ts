/** 输入校验：统一入口，拦截非法/超长输入 */

export type ValidateResult = { ok: true; value: Record<string, string> } | { ok: false; error: string };

const MAX_TITLE = 60;
const MAX_CONTENT = 2000;
const MAX_TAG = 20;
const MAX_USERNAME = 20;
const MIN_PASSWORD = 6;

export function validateAuthBody(body: unknown): ValidateResult {
  const { username, password } = (body || {}) as Record<string, unknown>;
  if (typeof username !== "string" || typeof password !== "string") {
    return { ok: false, error: "用户名与密码为必填字符串" };
  }
  if (username.length < 2 || username.length > MAX_USERNAME) {
    return { ok: false, error: `用户名长度须为 2-${MAX_USERNAME} 个字符` };
  }
  if (password.length < MIN_PASSWORD) {
    return { ok: false, error: `密码长度至少 ${MIN_PASSWORD} 位` };
  }
  return { ok: true, value: { username: username.trim(), password } };
}

export function validateInspirationBody(body: unknown, partial = false): ValidateResult {
  const { title, content, tag } = (body || {}) as Record<string, unknown>;
  const out: Record<string, string> = {};
  if (title !== undefined) {
    if (typeof title !== "string" || !title.trim()) return { ok: false, error: "标题不能为空" };
    if (title.length > MAX_TITLE) return { ok: false, error: `标题不能超过 ${MAX_TITLE} 字` };
    out.title = title.trim();
  } else if (!partial) {
    return { ok: false, error: "标题不能为空" };
  }
  if (content !== undefined) {
    if (typeof content !== "string" || !content.trim()) return { ok: false, error: "内容不能为空" };
    if (content.length > MAX_CONTENT) return { ok: false, error: `内容不能超过 ${MAX_CONTENT} 字` };
    out.content = content.trim();
  } else if (!partial) {
    return { ok: false, error: "内容不能为空" };
  }
  if (tag !== undefined) {
    if (typeof tag !== "string" || tag.length > MAX_TAG) return { ok: false, error: `标签不能超过 ${MAX_TAG} 字` };
    out.tag = tag.trim() || "未分类";
  }
  return { ok: true, value: out };
}

export function validatePolishBody(body: unknown): ValidateResult {
  const { content, style } = (body || {}) as Record<string, unknown>;
  if (typeof content !== "string" || !content.trim()) return { ok: false, error: "待润色内容不能为空" };
  if (content.length > MAX_CONTENT) return { ok: false, error: `内容不能超过 ${MAX_CONTENT} 字` };
  const styles = ["正式", "活泼", "精简"];
  if (typeof style !== "string" || !styles.includes(style)) {
    return { ok: false, error: `风格必须为：${styles.join(" / ")}` };
  }
  return { ok: true, value: { content: content.trim(), style } };
}
