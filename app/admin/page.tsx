import Link from 'next/link';
import { ArrowRight, BriefcaseBusiness, MailOpen, MapPinned, Store } from 'lucide-react';

const PAGES = [
  {
    href: '/admin/shops',
    title: '店舗一覧',
    description: '掲載店舗の基本情報、通知先、お気に入り、ドロワー編集をまとめて確認できます。',
    icon: Store,
  },
  {
    href: '/admin/jobs',
    title: '求人一覧',
    description: '店舗ごとの求人原稿を検索しながら、公開状態と原稿内容を素早く点検できます。',
    icon: BriefcaseBusiness,
  },
  {
    href: '/admin/applications',
    title: '応募管理',
    description: '新着応募から採用・見送りまで、対応状況と応募者情報を同じ画面で追跡できます。',
    icon: MailOpen,
  },
  {
    href: '/admin/areas',
    title: 'エリア管理',
    description: '親子エリア、近隣エリア、city_match（市区町村名で店舗を自動判定する条件）や station_match（最寄り駅で判定する条件）を画面上で編集できます。新しい募集エリアや駅名の追加にも管理画面から対応しやすく、公開側のエリア導線を動的に整備できます。',
    icon: MapPinned,
  },
];

export default function AdminHome() {
  return (
    <div className="admin-list-page space-y-6">
      <section className="rounded-md border border-ink/10 bg-white">
        <div className="p-6">
          <h1 className="text-3xl font-bold text-ink">お仕事さがす君 管理ページ</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink/65">
            求人管理ダッシュボードのデモです。店舗、求人、応募、エリアの主要画面を左のナビゲーションバーから移動できます。
            データはリポジトリ内のモックで、保存・お気に入り等の操作はブラウザ内で完結します。
          </p>
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {PAGES.map((page) => (
          <Link
            key={page.href}
            href={page.href}
            className="group rounded-md border border-ink/10 bg-white p-4 transition-colors hover:border-ink/30 hover:bg-ink/[0.02]"
          >
            <div className="flex items-start justify-between gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded border border-ink/10 bg-ink/[0.03] text-ink/70">
                <page.icon size={17} strokeWidth={2.25} />
              </span>
              <ArrowRight
                size={15}
                className="mt-1 text-ink/25 transition-transform group-hover:translate-x-0.5 group-hover:text-ink/55"
                strokeWidth={2.25}
              />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-ink">{page.title}</h2>
            <p className="mt-2 text-xs leading-relaxed text-ink/55">{page.description}</p>
          </Link>
        ))}
      </section>
    </div>
  );
}
