"use client";

import { useEffect, useState, useCallback } from "react";

type Inspiration = {
  id: number;
  title: string;
  content: string;
  tag: string;
  style: string;
  polished: boolean;
  updatedAt: string;
};

type AuthMode = "login" | "register";

export default function Home() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");

  const [items, setItems] = useState<Inspiration[]>([]);
  const [keyword, setKeyword] = useState("");
  const [tagFilter, setTagFilter] = useState("全部");

  const [nTitle, setNTitle] = useState("");
  const [nContent, setNContent] = useState("");
  const [nTag, setNTag] = useState("");

  const [polishStyle, setPolishStyle] = useState("正式");
  const [polishResults, setPolishResults] = useState<Record<number, { text: string; degraded: boolean }>>({});

  // 登录态检查 + 加载列表
  const loadList = useCallback(async () => {
    const qs = new URLSearchParams();
    if (keyword.trim()) qs.set("keyword", keyword.trim());
    if (tagFilter !== "全部") qs.set("tag", tagFilter);
    const resp = await fetch(`/api/inspirations?${qs}`, { cache: "no-store" });
    if (resp.status === 401) { setAuthed(false); return; }
    const data = await resp.json();
    setItems(data.items || []);
    setAuthed(true);
  }, [keyword, tagFilter]);

  useEffect(() => { loadList(); }, [loadList]);

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const url = authMode === "login" ? "/api/auth/login" : "/api/auth/register";
    const resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) { setMsg(data.error || "操作失败"); return; }
    if (authMode === "register") {
      setMsg("注册成功，请登录");
      setAuthMode("login");
      return;
    }
    await loadList();
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setAuthed(false);
    setItems([]);
  }

  async function createCard(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const resp = await fetch("/api/inspirations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: nTitle, content: nContent, tag: nTag }),
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) { setMsg(data.error || "创建失败"); return; }
    setNTitle(""); setNContent(""); setNTag("");
    await loadList();
  }

  async function removeCard(id: number) {
    if (!confirm("确认删除这张灵感卡片？")) return;
    const resp = await fetch(`/api/inspirations/${id}`, { method: "DELETE" });
    if (resp.ok) await loadList();
  }

  async function polish(id: number, content: string) {
    const resp = await fetch("/api/ai/polish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content, style: polishStyle }),
    });
    const data = await resp.json().catch(() => ({ result: "润色失败" }));
    setPolishResults((prev) => ({
      ...prev,
      [id]: { text: data.result || "润色失败", degraded: resp.status === 503 },
    }));
    if (resp.ok && data.result) {
      // 润色成功后直接更新卡片内容
      await fetch(`/api/inspirations/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: data.result, title: undefined, tag: undefined }),
      });
      await loadList();
    }
  }

  const allTags = Array.from(new Set(["全部", ...items.map((i) => i.tag)]));

  if (authed === null) return <div className="container empty-tip">加载中…</div>;

  if (!authed) {
    return (
      <div className="auth-panel">
        <h2>灵感集 {authMode === "login" ? "登录" : "注册"}</h2>
        {msg && <div className="msg-banner error">{msg}</div>}
        <form onSubmit={handleAuth}>
          <input
            placeholder="用户名（2-20 字符）"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <input
            type="password"
            placeholder="密码（至少 6 位）"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button className="btn" type="submit">
            {authMode === "login" ? "登录" : "注册"}
          </button>
        </form>
        <div
          className="switch"
          onClick={() => setAuthMode(authMode === "login" ? "register" : "login")}
        >
          {authMode === "login" ? "没有账号？去注册" : "已有账号？去登录"}
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <header className="app-header">
        <h1>灵感集</h1>
        <div className="user-box">
          <span>你好，{username || "创作者"}</span>
          <button className="btn small secondary" onClick={logout}>退出</button>
        </div>
      </header>

      {msg && <div className="msg-banner info">{msg}</div>}

      <form className="new-card-form" onSubmit={createCard}>
        <input
          placeholder="标题（60 字以内）"
          value={nTitle}
          onChange={(e) => setNTitle(e.target.value)}
        />
        <textarea
          placeholder="记下你的灵感草稿…（2000 字以内）"
          value={nContent}
          onChange={(e) => setNContent(e.target.value)}
        />
        <input
          placeholder="标签，如：文案 / 选题 / 金句（留空为未分类）"
          value={nTag}
          onChange={(e) => setNTag(e.target.value)}
        />
        <button className="btn" type="submit">保存灵感</button>
      </form>

      <div className="toolbar">
        <input
          type="text"
          placeholder="🔍 搜索标题或内容…"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <select value={tagFilter} onChange={(e) => setTagFilter(e.target.value)}>
          {allTags.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>

      {items.length === 0 ? (
        <div className="empty-tip">还没有灵感卡片，写下第一条吧 ✍️</div>
      ) : (
        <div className="card-grid">
          {items.map((item) => (
            <div className="card" key={item.id}>
              <h3>{item.title}</h3>
              <div className="content">{item.content}</div>
              <div className="meta">
                <span className="tag-chip">{item.tag}</span>
                {item.polished && <span className="style-chip">{item.style}</span>}
              </div>
              <div className="polish-box">
                <select value={polishStyle} onChange={(e) => setPolishStyle(e.target.value)}>
                  <option value="正式">正式</option>
                  <option value="活泼">活泼</option>
                  <option value="精简">精简</option>
                </select>
                <button
                  className="btn small"
                  style={{ marginLeft: 6 }}
                  onClick={() => polish(item.id, item.content)}
                >
                  AI 润色
                </button>
                {polishResults[item.id] && (
                  <div className={`polish-result ${polishResults[item.id].degraded ? "degraded" : ""}`}>
                    {polishResults[item.id].text}
                  </div>
                )}
              </div>
              <div className="actions">
                <button className="btn small danger" onClick={() => removeCard(item.id)}>删除</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
