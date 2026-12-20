import Link from "next/link";

/** 自定义 404 页面 */
export default function NotFound() {
  return (
    <main className="error-page">
      <h1>404</h1>
      <p>页面不存在或已被删除</p>
      <Link href="/">← 返回灵感集首页</Link>
    </main>
  );
}
