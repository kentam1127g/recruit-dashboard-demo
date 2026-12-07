import Link from 'next/link';
import { ArrowRight, BriefcaseBusiness, MailOpen, MapPinned, Store } from 'lucide-react';
import { getAreaBySlug, getChildAreaSlug, getRootAreaSlug, resolveShopAreaMatch } from '@/lib/constants/areas';
import { listShops, listJobsByShop } from '@/lib/mock/store';
import { getCachedAreaDefs } from '@/lib/services/areas';
import { shopDot } from '@/lib/utils/shop-status';
import { effectiveStatus } from '@/app/admin/jobs/_components/job-status';
import { FavoriteShopsCard, type FavoriteShopItem } from './_components/favorite-shops-card';
import { NotificationFeed } from './_components/notification-feed';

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

// お気に入り店舗カードの表示データはビルド時にモックから組み立てる（他ページと同じ静的エクスポート方針）。
// どの店舗がお気に入りかはクライアント側の可変状態なので、全店舗分を渡して絞り込みは
// FavoriteShopsCard（★のイベントバスと同期）に任せる。
async function buildFavoriteShopItems(): Promise<FavoriteShopItem[]> {
  const areaDefs = await getCachedAreaDefs();

  return listShops().map((shop) => {
    const stationNames = shop.station_accesses.map((a) => a.station.trim()).filter(Boolean);
    const match = resolveShopAreaMatch(shop.city ?? '', stationNames, shop.address_line1 ?? '', areaDefs);
    // バッジは店舗一覧と同じく丸め済みの子エリア1件のみ表示する
    const childSlug = match ? getChildAreaSlug(match.slug, areaDefs) : undefined;

    const jobs = listJobsByShop(shop.id).filter((job) => !job.deleted_at);
    const statuses = jobs.map((job) =>
      effectiveStatus({ status: job.status, publishedAt: job.published_at, validThrough: job.valid_through }),
    );
    const [firstAccess] = shop.station_accesses;

    return {
      id:   shop.id,
      name: shop.name,
      areaSlug:     childSlug ?? null,
      areaName:     childSlug ? (getAreaBySlug(childSlug, areaDefs)?.name ?? null) : null,
      areaRootSlug: childSlug ? (getRootAreaSlug(childSlug, areaDefs) ?? null) : null,
      address: [shop.prefecture, shop.city].filter(Boolean).join('') || '住所未登録',
      stationLabel: firstAccess
        ? `${firstAccess.station}駅${firstAccess.walk_minutes ? ` 徒歩${firstAccess.walk_minutes}分` : ''}`
        : null,
      dot: shopDot(jobs.map((job) => ({
        status: job.status, deleted_at: job.deleted_at, published_at: job.published_at,
      }))),
      publishedCount: statuses.filter((s) => s === 'published').length,
      draftCount:     statuses.filter((s) => s === 'draft').length,
    };
  });
}

export default async function AdminHome() {
  const favoriteShopItems = await buildFavoriteShopItems();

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

      {/* 日々の起点になる2枚（担当店舗のウォッチ + 届いたアクション）を横並びにする */}
      <section className="grid items-start gap-3 lg:grid-cols-2">
        <FavoriteShopsCard shops={favoriteShopItems} />
        <NotificationFeed />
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
