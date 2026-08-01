import { listShops, listJobsByShop, getFavoriteShopIdList } from '@/lib/mock/store';
import { getCachedAreaDefs } from '@/lib/services/areas';
import { getCachedCreatorOptions } from '@/lib/services/users';
import { ShopsPageClient, type ShopSourceRow } from './_components/shops-page-client';

// 店舗一覧。元システムは Server Component（shops-data.tsx）が searchParams と
// Supabase クエリで絞り込み・ソートまで行うが、静的エクスポートのデモでは
// ビルド時にモックから初期データだけ組み立て、絞り込み・ソート・ファセットは
// すべて ShopsPageClient（クライアント state）で行う。

export default async function ShopsPage() {
  const [areaDefs, creators] = await Promise.all([
    getCachedAreaDefs(),
    getCachedCreatorOptions(),
  ]);
  const favoriteShopIds = getFavoriteShopIdList();

  const shops: ShopSourceRow[] = listShops().map((shop) => ({
    id:                 shop.id,
    name:               shop.name,
    prefecture:         shop.prefecture,
    city:               shop.city,
    address_line1:      shop.address_line1,
    address_line2:      shop.address_line2,
    tel:                shop.tel,
    notification_email: shop.notification_email,
    line_direct_url:    shop.line_direct_url,
    updated_at:         shop.updated_at,
    created_by:         shop.created_by,
    station_accesses:   shop.station_accesses.map((a) => ({ station: a.station, lines: [...a.lines] })),
    jobs: listJobsByShop(shop.id).map((j) => ({
      id:            j.id,
      title:         j.title,
      status:        j.status,
      deleted_at:    j.deleted_at,
      published_at:  j.published_at,
      valid_through: j.valid_through,
    })),
  }));

  return (
    <div className="space-y-6">
      <ShopsPageClient
        initialShops={shops}
        creators={creators}
        areaDefs={areaDefs}
        favoriteShopIds={favoriteShopIds}
      />
    </div>
  );
}
