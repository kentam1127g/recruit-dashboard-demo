// 会員ドロワー用フェッチ・メモ追記のモック action（元システムでの定義場所に合わせてこのパスに置く）。
// 規約（DEMO-DESIGN.md）: 同パス・同名 export・'use server' なし・sleep() で疑似レイテンシ。
// UserDetail / UserMemo 型は元は lib/services/users.ts 定義だが、同ファイルは基盤（編集不可）のため
// ここに縮退版を定義する（応募一覧のドロワーで使うフィールドのみ）。

import { sleep } from '@/lib/mock/latency';
import { getMockUser } from '@/lib/mock/users';
import { getUserMemoList, appendUserMemo, type UserMemo } from '@/lib/mock/applications-store';

export type UserDetail = {
  id: string;
  displayName: string | null;
  /** LINE の表示名（連携済みの場合） */
  bookingName: string | null;
  email: string | null;
  role: string;
  lineConnected: boolean;
  lineSyncedAt: string | null;
  lastActiveAt: string | null;
  createdAt: string;
};

export type { UserMemo };

export type UserDrawerData = { user: UserDetail; memos: UserMemo[] };

export async function fetchUserForDrawer(userId: string): Promise<UserDrawerData | null> {
  await sleep();
  const user = getMockUser(userId);
  if (!user) return null;
  return {
    user: {
      id: user.id,
      displayName: user.displayName,
      bookingName: user.bookingName,
      email: user.email,
      role: user.role,
      lineConnected: user.lineConnected,
      lineSyncedAt: user.lineSyncedAt,
      lastActiveAt: user.lastActiveAt,
      createdAt: user.createdAt,
    },
    memos: getUserMemoList(userId),
  };
}

/** 会員メモを追記して作成された行を返す（作成者は固定 Viewer） */
export async function addUserMemoAction(userId: string, content: string): Promise<UserMemo> {
  await sleep();
  return appendUserMemo(userId, content);
}
