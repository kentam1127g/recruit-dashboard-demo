import { createSupabaseServiceClient } from '@/lib/supabase/server';
import { listApplications } from '@/lib/services/applications';
import { getFavoriteShopIds } from '@/lib/services/staff-shop-favorites';
import { MOCK_VIEWER } from '@/lib/mock/viewer';
import { AdminListHeader } from '@/app/admin/_components/admin-list-header';
import { ApplicationsPageClient } from './_components/applications-page-client';

// 静的エクスポートのためビルド時に prerender される。データはモックの初期値
// （lib/mock/applications.ts ほか）で、絞り込み・ドロワー・ステータス変更は
// すべて ApplicationsPageClient（クライアント側）が担う。
export default async function ApplicationsPage() {
  const supabase = createSupabaseServiceClient();
  const [{ data: applications }, favoriteShopIds] = await Promise.all([
    listApplications(supabase),
    // 閲覧者のお気に入り店舗（店舗セルの★表示用の初期値）
    getFavoriteShopIds(supabase, MOCK_VIEWER.user.id),
  ]);

  return (
    <div className="admin-list-page space-y-4">
      <AdminListHeader title="応募一覧" />

      <ApplicationsPageClient applications={applications} favoriteShopIds={favoriteShopIds} />
    </div>
  );
}
