// トップページ（/admin）が必要とするモック状態の同期読み出し。
// UI コンポーネントから lib/mock/* を直接触らない規約のための薄いラッパー（読み取り専用。
// 書き込みは app/admin/actions.ts 経由）。favorite-shop-ids.ts と同じ役割で、
// SPA 遷移で戻ってきたときに他ページでの操作結果（既読・応募ステータス）を初期値へ反映する。

import { listApplicationRows } from '@/lib/mock/applications-store';
import type { MockNotification } from '@/lib/mock/notifications';
import { getJob, listNotifications } from '@/lib/mock/store';

export function readNotifications(): MockNotification[] {
  return listNotifications();
}

/** 店舗 ID → 未対応（status: new）の応募件数。お気に入り店舗カードのバッジ用 */
export function readNewApplicationCounts(): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const application of listApplicationRows()) {
    if (application.status !== 'new') continue;
    const shopId = getJob(application.job_id)?.shop_id;
    if (!shopId) continue;
    counts[shopId] = (counts[shopId] ?? 0) + 1;
  }
  return counts;
}
