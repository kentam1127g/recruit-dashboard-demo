'use client';

import { useState } from 'react';
import { AtSign, MailOpen, ShieldCheck, Star } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { AdminLink as Link } from '@/components/admin-link';
import { EmptyState } from '@/components/ui/empty-state';
import { HelpTip } from '@/components/ui/help-tip';
import { NOTIFICATION_TYPE_LABEL, type MockNotificationType } from '@/lib/mock/notifications';
import { markAllNotificationsReadAction, markNotificationReadAction } from '@/app/admin/actions';
import { readNotifications } from './dashboard-source';

// 通知種別ごとのアイコンと配色（種別の識別は色ではなくアイコン + 見出し文言で担保する）
const TYPE_STYLE: Record<MockNotificationType, { icon: LucideIcon; className: string }> = {
  favorite:    { icon: Star,        className: 'bg-amber-50 text-amber-500' },
  application: { icon: MailOpen,    className: 'bg-sub-main-100 text-sub-main-300' },
  mention:     { icon: AtSign,      className: 'bg-main-100 text-main-500' },
  approval:    { icon: ShieldCheck, className: 'bg-sub-100 text-sub-500' },
};

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(iso));
}

/** トップページの通知欄。クリックで既読にしつつ関連ページへ遷移する。
 *  既読化は楽観更新（失敗時ロールバック）で、リロードすると初期状態に戻る＝ステートレスデモ */
export function NotificationFeed() {
  // 初期値はモック状態の同期読み出し。SPA 遷移で戻ったときに既読状態を引き継ぐ
  const [notifications, setNotifications] = useState(readNotifications);

  const unreadCount = notifications.filter((n) => !n.read).length;

  function setRead(ids: Set<string>, read: boolean) {
    setNotifications((prev) => prev.map((n) => (ids.has(n.id) ? { ...n, read } : n)));
  }

  function markRead(notificationId: string) {
    const target = notifications.find((n) => n.id === notificationId);
    if (!target || target.read) return; // 既読は no-op（遷移だけ行う）
    const ids = new Set([notificationId]);
    setRead(ids, true);
    void markNotificationReadAction(notificationId).catch(() => setRead(ids, false));
  }

  // 楽観更新で即座に未読 0 = ボタンが disabled になるため、連打ガードは別途持たない
  function markAllRead() {
    if (unreadCount === 0) return;
    const unreadIds = new Set(notifications.filter((n) => !n.read).map((n) => n.id));
    setRead(unreadIds, true);
    void markAllNotificationsReadAction().catch(() => setRead(unreadIds, false));
  }

  return (
    <section className="card flex flex-col">
      <div className="card-header flex items-center justify-between gap-3">
        <h2 className="card-title flex items-center">
          通知
          {unreadCount > 0 && (
            <span className="ml-1.5 rounded-full bg-sub-500 px-1.5 py-0.5 text-2xs font-semibold leading-none text-white tabular-nums">
              {unreadCount}
            </span>
          )}
          <HelpTip text="お気に入り登録・応募・メンション・承認依頼などのアクションが届きます。クリックすると既読になり関連ページへ移動します。" />
        </h2>
        <button
          type="button"
          onClick={markAllRead}
          disabled={unreadCount === 0}
          className="shrink-0 text-xs text-ink/50 transition-colors hover:text-ink disabled:cursor-default disabled:text-ink/20 disabled:hover:text-ink/20"
        >
          すべて既読にする
        </button>
      </div>

      {notifications.length === 0 ? (
        <EmptyState message="通知はありません。" />
      ) : (
        <ul className="divide-y divide-ink/10">
          {notifications.map((notification) => {
            const { icon: Icon, className } = TYPE_STYLE[notification.type];
            const unread = !notification.read;
            return (
              <li key={notification.id}>
                <Link
                  href={notification.href}
                  onClick={() => markRead(notification.id)}
                  className={[
                    // pl は border 2px と合わせてヘッダーの px-6（24px）に揃える
                    'flex gap-3 border-l-2 py-3 pl-[22px] pr-6 transition-colors hover:bg-ink/[0.02]',
                    unread ? 'border-sub-main-300' : 'border-transparent',
                  ].join(' ')}
                >
                  <span
                    className={[
                      'mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full',
                      unread ? className : 'bg-ink/5 text-ink/35',
                    ].join(' ')}
                  >
                    <Icon size={14} strokeWidth={2.25} />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <p className={['min-w-0 truncate text-sm', unread ? 'font-semibold text-ink' : 'text-ink/55'].join(' ')}>
                        {NOTIFICATION_TYPE_LABEL[notification.type]}
                      </p>
                      <span className="ml-auto shrink-0 text-2xs tabular-nums text-ink/35">
                        {formatDate(notification.createdAt)}
                      </span>
                      {/* 未読ドット。既読でも幅を確保して行の見出し位置がずれないようにする */}
                      <span
                        aria-hidden
                        className={['size-1.5 shrink-0 rounded-full', unread ? 'bg-sub-500' : 'bg-transparent'].join(' ')}
                      />
                    </div>
                    <p className={['mt-0.5 text-xs leading-relaxed', unread ? 'text-ink/65' : 'text-ink/40'].join(' ')}>
                      <span className="font-medium">{notification.actorName}</span>
                      <span className="mx-1 text-ink/25">|</span>
                      {notification.body}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
