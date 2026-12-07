// クライアントバンドル内のインメモリ可変状態（モジュールレベル）。
// SPA 遷移中は保持され、リロードで初期値（lib/mock/shops.ts 等）に戻る = ステートレスデモの意図どおり。
// 書き込み系のモック action はすべてここを経由する。UI コンポーネントから直接触らないこと
// （actions を挟むことで元コードとの diff を最小化する）。

import { MOCK_SHOPS, type MockShop } from './shops';
import { MOCK_JOBS, type MockJob } from './jobs';
import { MOCK_NOTIFICATIONS, type MockNotification } from './notifications';
import { MOCK_STAFF } from './staff';
import { MOCK_VIEWER } from './viewer';
import type { ShopMemo } from '@/lib/services/shop-memos';

// ── 店舗 ─────────────────────────────────────────────────────────────

const shopsById = new Map<string, MockShop>(
  MOCK_SHOPS.map((s) => [s.id, structuredClone(s)]),
);

export function listShops(): MockShop[] {
  return [...shopsById.values()];
}

export function getShop(shopId: string): MockShop | null {
  return shopsById.get(shopId) ?? null;
}

/** 店舗を部分更新して更新後の行を返す。存在しない id は null */
export function updateShop(shopId: string, patch: Partial<Omit<MockShop, 'id'>>): MockShop | null {
  const current = shopsById.get(shopId);
  if (!current) return null;
  const next = { ...current, ...patch, updated_at: new Date().toISOString() };
  shopsById.set(shopId, next);
  return next;
}

// ── 求人 ─────────────────────────────────────────────────────────────

const jobsById = new Map<string, MockJob>(
  MOCK_JOBS.map((j) => [j.id, structuredClone(j)]),
);

export function listJobs(): MockJob[] {
  return [...jobsById.values()];
}

export function listJobsByShop(shopId: string): MockJob[] {
  return [...jobsById.values()].filter((j) => j.shop_id === shopId);
}

export function getJob(jobId: string): MockJob | null {
  return jobsById.get(jobId) ?? null;
}

export function updateJob(jobId: string, patch: Partial<Omit<MockJob, 'id'>>): MockJob | null {
  const current = jobsById.get(jobId);
  if (!current) return null;
  const next = { ...current, ...patch, updated_at: new Date().toISOString() };
  jobsById.set(jobId, next);
  return next;
}

// ── 店舗お気に入り（閲覧スタッフ=固定 Viewer の★・イベントバスの裏側の状態） ──

const favoriteShopIds = new Set<string>(['shop-001', 'shop-006']);

export function getFavoriteShopIdList(): string[] {
  return [...favoriteShopIds];
}

export function isShopFavorited(shopId: string): boolean {
  return favoriteShopIds.has(shopId);
}

/** トグルして変更後の状態を返す */
export function toggleShopFavorite(shopId: string): boolean {
  if (favoriteShopIds.has(shopId)) {
    favoriteShopIds.delete(shopId);
    return false;
  }
  favoriteShopIds.add(shopId);
  return true;
}

// ── 通知（トップページのアクション通知欄。可変なのは既読フラグのみ） ──

const notificationsById = new Map<string, MockNotification>(
  MOCK_NOTIFICATIONS.map((n) => [n.id, structuredClone(n)]),
);

/** 新しい順（作成日時の降順）で全件返す */
export function listNotifications(): MockNotification[] {
  return [...notificationsById.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** 既読にして更新後の行を返す。存在しない id は null */
export function markNotificationRead(notificationId: string): MockNotification | null {
  const current = notificationsById.get(notificationId);
  if (!current) return null;
  if (current.read) return current;
  const next = { ...current, read: true };
  notificationsById.set(notificationId, next);
  return next;
}

/** 未読をすべて既読にして、既読化した件数を返す */
export function markAllNotificationsRead(): number {
  let updated = 0;
  for (const [id, notification] of notificationsById) {
    if (notification.read) continue;
    notificationsById.set(id, { ...notification, read: true });
    updated += 1;
  }
  return updated;
}

// ── 店舗メモ（追記式・新しい順） ─────────────────────────────────────

let memoSeq = 0;

const shopMemosByShopId = new Map<string, ShopMemo[]>([
  ['shop-001', [
    {
      id: 'memo-001',
      content: '駅チカで応募が集まりやすい。写真の差し替えを提案予定。',
      createdBy: 'staff-002',
      createdByName: staffName('staff-002'),
      createdAt: '2026-07-24T15:00:00+09:00',
    },
  ]],
  ['shop-003', [
    {
      id: 'memo-002',
      content: '店長交代あり。次回更新時に応募受付先の確認を。',
      createdBy: 'staff-001',
      createdByName: staffName('staff-001'),
      createdAt: '2026-07-29T11:30:00+09:00',
    },
  ]],
]);

function staffName(staffId: string): string | null {
  return MOCK_STAFF.find((s) => s.id === staffId)?.name ?? null;
}

export function getShopMemoList(shopId: string): ShopMemo[] {
  return [...(shopMemosByShopId.get(shopId) ?? [])];
}

/** メモを追記して作成された行を返す（作成者は固定 Viewer） */
export function appendShopMemo(shopId: string, content: string): ShopMemo {
  memoSeq += 1;
  const memo: ShopMemo = {
    id: `memo-new-${memoSeq}`,
    content: content.trim(),
    createdBy: MOCK_VIEWER.user.id,
    createdByName: MOCK_VIEWER.displayName,
    createdAt: new Date().toISOString(),
  };
  const list = shopMemosByShopId.get(shopId) ?? [];
  shopMemosByShopId.set(shopId, [memo, ...list]);
  return memo;
}
