import Link from 'next/link';

const PAGES = [
  {
    href: '/admin/shops',
    title: '店舗一覧',
    description: 'テーブル + 店舗ドロワー。未保存変更ガード（dirty 判定）とお気に入り★のリアルタイム同期',
  },
  {
    href: '/admin/jobs',
    title: '求人一覧',
    description: 'ファセットフィルタ付きテーブル。同じ店舗ドロワーを別ページから再利用',
  },
  {
    href: '/admin/areas',
    title: 'エリア管理',
    description: '親→子→孫のエリアツリーと店舗の所属判定',
  },
  {
    href: '/admin/applications',
    title: '応募管理',
    description: '1つのドロワーで店舗・会員・ゲストの3種の中身を差し替える union パターン',
  },
];

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-8 px-6 py-16">
      <header>
        <h1 className="text-3xl font-bold text-ink">お仕事さがす君 管理ページ</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink/70">
          求人管理ダッシュボードのデモです。データはすべてリポジトリ内のモックで、保存・お気に入り等の操作は
          ブラウザ内で完結します（リロードで元に戻ります）。
        </p>
      </header>
      <ul className="grid gap-4 sm:grid-cols-2">
        {PAGES.map((page) => (
          <li key={page.href}>
            <Link
              href={page.href}
              className="card block h-full p-5 transition hover:border-main-300 hover:shadow-glass"
            >
              <span className="text-lg font-semibold text-main-500">{page.title}</span>
              <p className="mt-2 text-xs leading-relaxed text-ink/60">{page.description}</p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
