'use client';

import { PersonProfileCard } from '@/app/admin/_components/person-profile-card';
import { MemoCardBase } from '@/app/admin/_components/user-memo-card';
import { addUserMemoAction } from '../actions';
import type { UserDetail, UserMemo } from '../actions';

// 名前・ロール・最終アクセスは上部固定ヘッダー（PersonDrawerTitle / PersonLastActive）へ
// 移動済みのため、本体はカード枠なしのフラット構成（元実装と同じ）。
// デモ縮退: 元の UserProfileSection（名前編集・ロール変更つき）は詳細ページ前提のため持ち込まず、
// 表示専用の PersonProfileCard を直接使う。
export function UserDrawerContent({
  user,
  memos,
}: {
  user: UserDetail;
  memos: UserMemo[];
}) {
  return (
    <div className="p-6">
      <PersonProfileCard
        email={user.email}
        lineConnected={user.lineConnected}
        registeredAt={user.createdAt}
        lineName={user.bookingName}
        lineSyncedAt={user.lineSyncedAt}
        frameless
        hideHeader
      />
      {/* メモは付随セクションとしてカードのまま（本体フラットとの階層づけ・元実装と同じ） */}
      <div className="mt-6">
        <MemoCardBase
          initialMemos={memos}
          onAdd={(content) => addUserMemoAction(user.id, content)}
        />
      </div>
    </div>
  );
}
