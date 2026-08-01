'use client';

import { AreaBadge } from '@/components/ui/area-badge';
import { ShopForm } from '../[id]/_components/shop-form';
import { effectiveStatus, STATUS_LABEL, STATUS_BADGE } from '@/app/admin/jobs/_components/job-status';
import { ShopMemoCard } from '@/app/admin/_components/shop-memo-card';
import { ShopFavoriteButton } from '@/app/admin/_components/shop-favorite-star';
import type { AdminOption, DrawerJob, DrawerShop } from '@/app/admin/types';

export type { DrawerJob, DrawerShop };

/** ドロワー上部固定ヘッダー右端のアクション（お気に入りトグル）。Drawer の headerAction に渡す。
 *  デモでは詳細ページが無いため「詳細を開く」ボタンは持たない（DEMO-DESIGN.md） */
export function ShopDrawerDetailButton({ shop }: { shop: DrawerShop }) {
  return (
    <ShopFavoriteButton key={shop.id} shopId={shop.id} initialFavorited={shop.favorited ?? false} />
  );
}

/** ドロワー上部固定ヘッダー用のタイトル（エリアチップ + 店舗名）。
 *  各画面の Drawer title に `shop ? <ShopDrawerTitle shop={shop} /> : フォールバック文字列` で渡す */
export function ShopDrawerTitle({ shop }: { shop: DrawerShop }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      {shop.area_slug && (
        <AreaBadge slug={shop.area_slug} name={shop.area_name ?? undefined} rootSlug={shop.area_root_slug ?? undefined} grand={false} className="shrink-0" omitSuffix />
      )}
      <span className="truncate">{shop.name || '店舗詳細'}</span>
    </span>
  );
}


/**
 * 店舗ドロワーの共通コンテンツ（店舗フォーム + 紐づき求人）。
 * /admin/shops・/admin/areas・/admin/jobs の店舗ドロワーで共用する。
 * 紐づき求人セクションは shop.jobs を渡したときのみ表示する。
 */
export function ShopDrawerContent({ shop, onShopSaved }: {
  shop: DrawerShop;
  /** 元シグネチャ互換のため受けるが未使用（担当スタッフ選択 UI はデモ対象外） */
  admins?: AdminOption[];
  /** 保存成功時に親のドロワー state を更新（上部固定タイトルの店舗名ライブ反映） */
  onShopSaved?: (patch: { name: string }) => void;
}) {
  const showJobs   = shop.jobs != null;
  const linkedJobs = (shop.jobs ?? []).filter((job) => !job.deleted_at);
  const activeJobs = linkedJobs.filter((job) => ['published', 'draft'].includes(job.status));
  const otherJobs  = linkedJobs.filter((job) => !['published', 'draft'].includes(job.status));

  return (
    // カード枠なしのフラット構成:
    // 基本情報〜アクセス（フォーム内部の罫線リズム）に「求人」も同じ罫線+card-title で続ける。
    // pb-24: 変更時にドロワー下部へ出るフロート保存バー（約60px）がメモの追記ボタンに重ならない逃げ
    <div className="p-6 pb-24">
      {/* エリアチップ+店舗名の行は上部固定ヘッダー（ShopDrawerTitle）が担う */}
      <h2 className="card-title mb-5">基本情報</h2>
      <ShopForm
          shopId={shop.id}
          name={shop.name ?? ''}
          postalCode={shop.postal_code ?? ''}
          prefecture={shop.prefecture ?? ''}
          city={shop.city ?? ''}
          addressLine1={shop.address_line1 ?? ''}
          addressLine2={shop.address_line2 ?? ''}
          tel={shop.tel ?? ''}
          notificationEmail={shop.notification_email ?? ''}
          lineDirectUrl={shop.line_direct_url ?? ''}
          mapEmbedUrl={shop.map_embed_url ?? ''}
          stationAccesses={shop.station_accesses ?? []}
          accessNote={shop.access_note ?? ''}
          genreId={shop.genre_id ?? null}
          inDrawer
          onSaved={(v) => onShopSaved?.({ name: v.name })}
        />
      {/* 求人は付随セクションとしてカードに戻す（フォーム本体=フラットとの階層づけ）。
          デモでは求人詳細ページが無いため、行の編集リンク・追加ボタンは持たない */}
      {showJobs && (
      <section className="card mt-6">
        <div className="flex items-center justify-between px-6 pb-1 pt-4">
          <h2 className="card-title">求人一覧</h2>
        </div>
        {/* 0件でもカラム見出し行+罫線は出す */}
        <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink/10">
                {/* w-px+nowrap: 内容幅までカラムを絞る */}
                <th className="th w-px whitespace-nowrap pr-4">ステータス</th>
                <th className="th">求人タイトル</th>
              </tr>
            </thead>
            <tbody>
              {linkedJobs.length === 0 && (
                <tr>
                  <td colSpan={2} className="td py-6 text-center text-ink/40">求人が登録されていません</td>
                </tr>
              )}
              {[...activeJobs, ...otherJobs].map((job) => {
                // admin/jobs のステータスカラムと同じ導出・体裁（EffectiveStatus・改行なしテキスト）
                const st = effectiveStatus({ status: job.status, publishedAt: job.published_at ?? null, validThrough: job.valid_through ?? null });
                return (
                <tr key={job.id} className="border-b border-ink/8 last:border-0">
                  <td className="td whitespace-nowrap py-2 text-center">
                    <span className={`text-xs font-medium ${STATUS_BADGE[st]}`}>{STATUS_LABEL[st]}</span>
                  </td>
                  <td className="td py-2">{job.title ?? '無題の求人'}</td>
                </tr>
                );
              })}
            </tbody>
          </table>
      </section>
      )}

      {/* 店舗メモ（fetchShopForDrawer が memos を付与） */}
      {shop.memos && (
        <div className="mt-6">
          <ShopMemoCard shopId={shop.id} initialMemos={shop.memos} />
        </div>
      )}
    </div>
  );
}
