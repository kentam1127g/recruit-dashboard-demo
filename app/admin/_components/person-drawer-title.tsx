import type { ReactNode } from 'react';

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(iso));
}

/** ユーザー系ドロワー（会員/ゲスト等）の上部固定ヘッダー用タイトル（名前 + ロールバッジ）。
 *  Drawer の title に渡す */
export function PersonDrawerTitle({
  name, role,
}: {
  name: string | null;
  role?: ReactNode;
}) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <span className="truncate">{name ?? <span className="text-ink/30">未設定</span>}</span>
      {role && <span className="shrink-0">{role}</span>}
    </span>
  );
}

/** 最終アクセス表示（ヘッダー右端に置く。Drawer の headerAction に渡す） */
export function PersonLastActive({ lastActiveAt }: { lastActiveAt?: string | null }) {
  if (!lastActiveAt) return null;
  return (
    <span className="shrink-0 text-xs font-normal text-ink/40">最終アクセス：{formatDate(lastActiveAt)}</span>
  );
}
