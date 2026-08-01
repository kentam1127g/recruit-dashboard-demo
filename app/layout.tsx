import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'お仕事さがす君 管理ページ',
  description: '求人管理ダッシュボードのデモ（モックデータ・ステートレス動作）',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body className="bg-white text-ink antialiased">{children}</body>
    </html>
  );
}
