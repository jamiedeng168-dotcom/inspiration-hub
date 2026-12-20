import { describe, it, expect, beforeAll } from "vitest";
import { POST as register } from "@/app/api/auth/register/route";
import { POST as login } from "@/app/api/auth/login/route";
import { GET as list, POST as create } from "@/app/api/inspirations/route";
import { PUT as update, DELETE as remove } from "@/app/api/inspirations/[id]/route";
import { prisma } from "@/lib/db";

const u = Date.now().toString();
let cookieA = "";
let cookieB = "";

async function loginCookie(username: string, password: string) {
  const resp = await login(
    new Request("http://localhost/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    })
  );
  const raw = resp.headers.get("set-cookie") || "";
  return raw.split(";")[0];
}

beforeAll(async () => {
  for (const name of [`ga_${u}`, `gb_${u}`]) {
    await register(
      new Request("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: name, password: "pass123456" }),
      })
    );
  }
  cookieA = await loginCookie(`ga_${u}`, "pass123456");
  cookieB = await loginCookie(`gb_${u}`, "pass123456");
});

describe("灵感卡片 CRUD / 权限隔离 / 搜索筛选", () => {
  it("未登录访问返回 401", async () => {
    const resp = await list(new Request("http://localhost/api/inspirations"));
    expect(resp.status).toBe(401);
  });

  it("创建卡片 + 用户间数据隔离（B 不可见、不可改删 A 的卡片）", async () => {
    // A 创建
    const created = await create(
      new Request("http://localhost/api/inspirations", {
        method: "POST",
        headers: { "Content-Type": "application/json", cookie: cookieA },
        body: JSON.stringify({ title: "秋天的第一条推文", content: "风把夏天的噪音都吹走了", tag: "文案" }),
      })
    );
    expect(created.status).toBe(201);
    const card = (await created.json()) as { id: number };
    expect(card.id).toBeGreaterThan(0);

    // B 列表看不到 A 的卡片
    const listB = await list(
      new Request("http://localhost/api/inspirations", { headers: { cookie: cookieB } })
    );
    const itemsB = (await listB.json()) as { items: { id: number }[] };
    expect(itemsB.items.some((i) => i.id === card.id)).toBe(false);

    // B 修改 / 删除 A 的卡片 → 404
    const putB = await update(
      new Request(`http://localhost/api/inspirations/${card.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", cookie: cookieB },
        body: JSON.stringify({ title: "越权改标题" }),
      }),
      { params: { id: String(card.id) } }
    );
    expect(putB.status).toBe(404);

    const delB = await remove(
      new Request(`http://localhost/api/inspirations/${card.id}`, {
        method: "DELETE",
        headers: { cookie: cookieB },
      }),
      { params: { id: String(card.id) } }
    );
    expect(delB.status).toBe(404);

    // A 自己可以改
    const putA = await update(
      new Request(`http://localhost/api/inspirations/${card.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", cookie: cookieA },
        body: JSON.stringify({ content: "秋天来了，风把夏天的噪音都吹走了" }),
      }),
      { params: { id: String(card.id) } }
    );
    expect(putA.status).toBe(200);
  });

  it("关键词搜索与标签筛选只返回匹配项", async () => {
    // A 再造两条不同标签的卡片
    for (const c of [
      { title: "校园vlog选题", content: "拍图书馆清晨五点半", tag: "选题" },
      { title: "读书博主金句", content: "这本书劝你深夜别翻开", tag: "金句" },
    ]) {
      await create(
        new Request("http://localhost/api/inspirations", {
          method: "POST",
          headers: { "Content-Type": "application/json", cookie: cookieA },
          body: JSON.stringify(c),
        })
      );
    }

    // 标签筛选
    const byTag = await list(
      new Request("http://localhost/api/inspirations?tag=金句", { headers: { cookie: cookieA } })
    );
    const tagItems = (await byTag.json()) as { items: { tag: string }[] };
    expect(tagItems.items.length).toBeGreaterThan(0);
    expect(tagItems.items.every((i) => i.tag === "金句")).toBe(true);

    // 关键词搜索
    const byKw = await list(
      new Request("http://localhost/api/inspirations?keyword=图书馆", { headers: { cookie: cookieA } })
    );
    const kwItems = (await byKw.json()) as { items: { title: string }[] };
    expect(kwItems.items.some((i) => i.title === "校园vlog选题")).toBe(true);
    expect(kwItems.items.every((i) => i.title.includes("图书馆") || i.content.includes("图书馆"))).toBe(true);
  });

  it("空标题 / 超长内容被输入校验拦截", async () => {
    const empty = await create(
      new Request("http://localhost/api/inspirations", {
        method: "POST",
        headers: { "Content-Type": "application/json", cookie: cookieA },
        body: JSON.stringify({ title: "", content: "内容" }),
      })
    );
    expect(empty.status).toBe(400);

    const tooLong = await create(
      new Request("http://localhost/api/inspirations", {
        method: "POST",
        headers: { "Content-Type": "application/json", cookie: cookieA },
        body: JSON.stringify({ title: "标题", content: "x".repeat(2001) }),
      })
    );
    expect(tooLong.status).toBe(400);
  });
});
