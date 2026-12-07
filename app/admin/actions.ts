// トップページ（/admin）の書き込み系モック action。
// 規約（DEMO-DESIGN.md）: 'use server' を外したプレーン async 関数として提供し、
// sleep() で疑似レイテンシを挟んだうえで書き込みは lib/mock/store.ts へ行う。

import { sleep } from '@/lib/mock/latency';
import { markAllNotificationsRead, markNotificationRead } from '@/lib/mock/store';

/** 通知を既読にする。戻り値は変更後の状態（存在しない id でも既読扱いで返す） */
export async function markNotificationReadAction(
  notificationId: string,
): Promise<{ read: boolean }> {
  await sleep();
  const updated = markNotificationRead(notificationId);
  if (!updated) throw new Error('通知が見つかりません');
  return { read: updated.read };
}

/** 未読の通知をすべて既読にする。戻り値は既読化した件数 */
export async function markAllNotificationsReadAction(): Promise<{ updated: number }> {
  await sleep();
  return { updated: markAllNotificationsRead() };
}
