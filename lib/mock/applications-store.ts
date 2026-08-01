// 応募まわりのインメモリ可変状態（lib/mock/store.ts と同じ設計・応募ページ用に分離）。
// SPA 遷移中は保持され、リロードで初期値（lib/mock/applications.ts）に戻る。
// 書き込みはモック actions 経由のみ。UI コンポーネントから直接触らないこと。

import { MOCK_APPLICATIONS, type MockApplication } from './applications';
import { MOCK_VIEWER } from './viewer';
import type { AdminStatusValue } from '@/lib/constants/application-status';

// ── 応募 ─────────────────────────────────────────────────────────────

const applicationsById = new Map<string, MockApplication>(
  MOCK_APPLICATIONS.map((a) => [a.id, structuredClone(a)]),
);

export function listApplicationRows(): MockApplication[] {
  return [...applicationsById.values()];
}

export function getApplicationRow(applicationId: string): MockApplication | null {
  return applicationsById.get(applicationId) ?? null;
}

/** ステータスを更新して更新後の行を返す。存在しない id は null */
export function updateApplicationStatus(
  applicationId: string,
  status: AdminStatusValue,
): MockApplication | null {
  const current = applicationsById.get(applicationId);
  if (!current) return null;
  const next = { ...current, status };
  applicationsById.set(applicationId, next);
  return next;
}

// ── 会員メモ（追記式・新しい順。店舗メモと同じ体裁） ──────────────────

export type UserMemo = {
  id: string;
  content: string;
  createdBy: string | null;
  createdByName: string | null;
  createdAt: string;
};

let userMemoSeq = 0;

const userMemosByUserId = new Map<string, UserMemo[]>([
  ['user-101', [
    {
      id: 'user-memo-001',
      content: '返信が早く丁寧。カフェ系の求人を優先して案内する。',
      createdBy: 'staff-002',
      createdByName: '佐藤 健一',
      createdAt: '2026-07-28T16:20:00+09:00',
    },
  ]],
  ['user-103', [
    {
      id: 'user-memo-002',
      content: '早朝帯を希望。電話は日中つながりにくい（メール連絡が確実）。',
      createdBy: 'staff-001',
      createdByName: '山田 花子',
      createdAt: '2026-07-21T10:05:00+09:00',
    },
  ]],
]);

export function getUserMemoList(userId: string): UserMemo[] {
  return [...(userMemosByUserId.get(userId) ?? [])];
}

/** メモを追記して作成された行を返す（作成者は固定 Viewer） */
export function appendUserMemo(userId: string, content: string): UserMemo {
  userMemoSeq += 1;
  const memo: UserMemo = {
    id: `user-memo-new-${userMemoSeq}`,
    content: content.trim(),
    createdBy: MOCK_VIEWER.user.id,
    createdByName: MOCK_VIEWER.displayName,
    createdAt: new Date().toISOString(),
  };
  const list = userMemosByUserId.get(userId) ?? [];
  userMemosByUserId.set(userId, [memo, ...list]);
  return memo;
}
