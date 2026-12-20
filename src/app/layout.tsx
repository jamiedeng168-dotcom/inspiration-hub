import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "灵感集 Inspiration Hub",
  description: "为内容创作者提供灵感收集、AI 润色与分类管理的轻量工具",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
