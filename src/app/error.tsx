"use client";

/** 全局 500 错误页（渲染异常兜底） */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="error-page">
      <h1>500</h1>
      <p>服务器开小差了，请稍后重试</p>
      <button onClick={() => reset()}>重试一下</button>
    </main>
  );
}
