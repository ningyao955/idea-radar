import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "IdeaRadar · AI 产品点子六维雷达评估",
  description:
    "专为 AI 创作者与独立开发者打造的六维雷达图评估工作台：多模板与自定义维度评分、分维度诊断与可落地 MVP 改进建议。",
};

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var saved = localStorage.getItem('idea_radar_v1_theme');
    if (saved === 'dark') {
      document.documentElement.classList.add('dark');
    } else if (saved === 'light') {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen ambient-canvas antialiased selection:bg-[#5B8CFF]/20 selection:text-[#121418] dark:selection:text-white">
        {children}
      </body>
    </html>
  );
}
