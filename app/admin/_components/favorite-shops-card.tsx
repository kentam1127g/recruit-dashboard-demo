'use client';

import { useState } from 'react';
import { ArrowRight, MailOpen } from 'lucide-react';
import { AdminLink as Link } from '@/components/admin-link';
import { AreaBadge, AreaNoneBadge } from '@/components/ui/area-badge';
import { EmptyState } from '@/components/ui/empty-state';
import { HelpTip } from '@/components/ui/help-tip';
import { StatusDot } from '@/components/ui/status-dot';
import { DOT_CLASS, DOT_TITLE } from '@/lib/utils/shop-status';
import { ShopFavoriteStarCell, useShopFavorites } from './shop-favorite-star';
import { readFavoriteShopIds } from './favorite-shop-ids';
import { readNewApplicationCounts } from './dashboard-source';

/** page.tsx（Server Component）がビルド時にモックから組み立てて渡す1店舗分の表示データ。
 *  ★の対象は全店舗なので、お気に入りかどうかに関わらず全件を受け取り、絞り込みはここで行う */
export type FavoriteShopItem = {
  id: string;
  name: string;
  /** 丸め済み子エリア（バッジ表示用。未割り当ては null） */
  areaSlug: string | null;
  areaName: string | null;
  /** バッジ配色キー（ルートまで解決済み） */
  areaRootSlug: string | null;
  address: string;
  /** 「新宿駅 徒歩3分」。駅アクセス未登録は null */
  stationLabel: string | null;
  /** 求人の掲載状況ドット（店舗一覧のステータスドットと同じ導出） */
  dot: 'green' | 'blue' | null;
  publishedCount: number;
  draftCount: number;
};

/** トップページのお気に入り店舗一覧。★は店舗一覧・ドロワーとイベントバスで同期し、
 *  ここで解除するとその場で行が消える（＝他ページの★表示も同時に落ちる） */
export function FavoriteShopsCard({ shops }: { shops: FavoriteShopItem[] }) {
  // 初期値はモック状態の同期読み出し。SPA 遷移で他ページの操作結果を引き継ぐ
  const [initialFavoriteIds] = useState(readFavoriteShopIds);
  const [newApplicationCounts] = useState(readNewApplicationCounts);
  const { favIds, toggle } = useShopFavorites(initialFavoriteIds);

  const favoriteShops = shops.filter((shop) => favIds.has(shop.id));

  return (
    <section className="card flex flex-col">
      <div className="card-header flex items-center justify-between gap-3">
        <h2 className="card-title flex items-center">
          お気に入り店舗
          <span className="ml-1.5 text-xs font-normal text-ink/40">{favoriteShops.length}件</span>
          <HelpTip text="店舗一覧・求人一覧・ドロワーの★と同じ状態を共有します。ここで★を外すと一覧側の表示も同時に切り替わります。" />
        </h2>
        <Link
          href="/admin/shops"
          className="group flex shrink-0 items-center gap-1 text-xs text-ink/50 transition-colors hover:text-ink"
        >
          店舗一覧へ
          <ArrowRight size={12} strokeWidth={2.25} className="transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>

      {favoriteShops.length === 0 ? (
        <EmptyState message="お気に入りに登録した店舗がここに並びます。店舗一覧の★から登録してください。" />
      ) : (
        <ul className="divide-y divide-ink/10">
          {favoriteShops.map((shop) => {
            const newApplications = newApplicationCounts[shop.id] ?? 0;
            return (
              // group/row: ★セルがホバー表示の判定に使う（お気に入り済みは常時表示だが体裁を揃える）
              <li key={shop.id} className="group/row px-6 py-3 transition-colors hover:bg-ink/[0.02]">
                <div className="flex items-center gap-2">
                  <ShopFavoriteStarCell shopId={shop.id} favorited onToggle={toggle} />
                  <StatusDot
                    colorClass={shop.dot ? DOT_CLASS[shop.dot] : 'bg-ink/15'}
                    title={shop.dot ? DOT_TITLE[shop.dot] : '掲載中の求人なし'}
                  />
                  <Link href="/admin/shops" className="min-w-0 truncate text-sm font-medium text-ink hover:underline">
                    {shop.name}
                  </Link>
                  {shop.areaSlug
                    ? <AreaBadge
                        slug={shop.areaSlug}
                        name={shop.areaName ?? undefined}
                        rootSlug={shop.areaRootSlug ?? undefined}
                        grand={false}
                        omitSuffix
                        className="shrink-0"
                      />
                    : <AreaNoneBadge className="shrink-0" />}
                  {newApplications > 0 && (
                    <Link
                      href="/admin/applications"
                      className="ml-auto flex shrink-0 items-center gap-1 rounded bg-sub-main-100 px-1.5 py-0.5 text-2xs font-medium text-sub-main-400 transition-opacity hover:opacity-80"
                    >
                      <MailOpen size={11} strokeWidth={2.25} />
                      未対応 {newApplications}
                    </Link>
                  )}
                </div>

                {/* pl-11: ★（20px）+ gap（8px）+ ドット（8px）+ gap（8px）= 店舗名の開始位置に揃える */}
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 pl-11 text-xs text-ink/45">
                  <span className="truncate">{shop.address}</span>
                  {shop.stationLabel && <span className="truncate">{shop.stationLabel}</span>}
                  <span className="tabular-nums">
                    公開中 {shop.publishedCount} ・ 下書き {shop.draftCount}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
