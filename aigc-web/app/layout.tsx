import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: 'AIGC 视频生成平台',
  description: '基于AI的视频生成、编辑和处理平台',
  keywords: ['AIGC', '视频生成', 'AI', '视频编辑'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN" className="dark">
      <body className={`${inter.variable} font-sans antialiased bg-runway-black text-runway-white`}>
        {children}
      </body>
    </html>
  );
}
