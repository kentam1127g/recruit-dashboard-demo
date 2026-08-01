'use client';

import { useState, useEffect, useMemo } from 'react';
import { Globe, Phone, MessageCircle, Search } from 'lucide-react';
import { Drawer } from '@/components/ui/drawer';
import { EmptyState } from '@/components/ui/empty-state';
import { ShopDrawerContent, ShopDrawerDetailButton, ShopDrawerTitle } from '@/app/admin/shops/_components/shop-drawer-content';
import type { DrawerShop } from '@/app/admin/shops/_components/shop-drawer-content';
import { UserDrawerContent } from '@/app/admin/users/_components/user-drawer-content';
import { GuestDrawerContent } from './guest-drawer-content';
import type { ApplicationListItem, ApplicationChannel } from '@/lib/services/applications';
import type { UserDrawerData } from '@/app/admin/users/actions';
import type { GuestDrawerData } from '../actions';
import { fetchShopForDrawer, fetchGuestForDrawer } from '../actions';
import { PersonDrawerTitle, PersonLastActive } from '@/app/admin/_components/person-drawer-title';
import { RoleBadge } from '@/app/admin/_components/role-badge';
import { fetchUserForDrawer } from '@/app/admin/users/actions';
import { useShopFavorites } from '@/app/admin/_components/shop-favorite-star';
import { ADMIN_STATUS_OPTIONS, type AdminStatusValue } from '@/lib/constants/application-status';
import { ApplicationsTableBody } from './applications-table-body';

// ドロワーはページ内に1つだけ。開閉はローカル状態で持ち（URL を変えない＝一覧の
// 再レンダリングを発生させない）、種類が切り替わるときはアニメーションなしで中身を差し替える。
type ActiveDrawer =
  | { kind: 'shop'; id: string }
  | { kind: 'user'; id: string }
  | { kind: 'guest'; id: string }
  | null;

// 種別フィルタの選択肢（元 AdminFilterBar の CHANNEL_FILTER と同じ配色・アイコン）
const CHANNEL_OPTIONS: { value: ApplicationChannel; label: string; icon: React.ReactElement; activeClassName: string }[] = [
  { value: 'web',  label: 'メール', icon: <Globe size={12} strokeWidth={1.5} />, activeClassName: 'border-blue-200 bg-blue-50 text-blue-600' },
  { value: 'tel',  label: 'TEL',    icon: <Phone size={12} strokeWidth={1.5} />, activeClassName: 'border-amber-200 bg-amber-50 text-amber-600' },
  { value: 'line', label: 'LINE',   icon: <MessageCircle size={12} strokeWidth={1.5} />, activeClassName: 'border-green-200 bg-green-50 text-green-600' },
];

export function ApplicationsPageClient({
  applications,
  favoriteShopIds,
}: {
  applications: ApplicationListItem[];
  /** 閲覧者のお気に入り店舗 ID（店舗セルの★表示用・ビルド時の初期値） */
  favoriteShopIds: string[];
}) {
  // ── 絞り込み（静的エクスポートのためすべてクライアント state。URL には載せない） ──
  const [channel, setChannel] = useState<ApplicationChannel | null>(null);
  const [status, setStatus]   = useState<AdminStatusValue | null>(null);
  const [q, setQ] = useState('');

  // ステータス変更のクライアント反映（StatusSelect の保存成功 → フィルタと連動）
  const [statusOverrides, setStatusOverrides] = useState<Map<string, AdminStatusValue>>(new Map());

  // 店舗★のイベントバス購読（ドロワー内の★トグルとテーブルの★セルがリアルタイム連動）
  const { favIds } = useShopFavorites(favoriteShopIds);

  const effectiveApplications = useMemo(
    () => applications.map((a) => {
      const override = statusOverrides.get(a.id);
      return override && override !== a.status ? { ...a, status: override } : a;
    }),
    [applications, statusOverrides],
  );

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return effectiveApplications.filter((a) => {
      if (channel && !a.appType.startsWith(channel)) return false;
      if (status && a.status !== status) return false;
      if (query) {
        const haystack = [a.name, a.displayName, a.email, a.shopName, a.jobTitle]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [effectiveApplications, channel, status, q]);

  const hasFilter = !!(channel || status || q.trim());

  // ── union ドロワー ─────────────────────────────────────────────────
  const [activeDrawer, setActiveDrawer] = useState<ActiveDrawer>(null);
  const [shopData, setShopData]   = useState<DrawerShop | null>(null);
  const [userData, setUserData]   = useState<UserDrawerData | null>(null);
  const [guestData, setGuestData] = useState<GuestDrawerData | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!activeDrawer) {
      // 閉じるアニメーション中も表示を保持するため、ここでは破棄しない（次回開時にリセット）
      setIsLoading(false);
      return;
    }
    let ignore = false;
    setShopData(null);
    setUserData(null);
    setGuestData(null);
    setIsLoading(true);
    const { kind, id } = activeDrawer;
    const fetching =
      kind === 'shop'
        ? fetchShopForDrawer(id).then((d) => { if (!ignore) setShopData(d); })
        : kind === 'user'
          ? fetchUserForDrawer(id).then((d) => { if (!ignore) setUserData(d); })
          : fetchGuestForDrawer(id).then((d) => { if (!ignore) setGuestData(d); });
    void fetching
      .then(() => { if (!ignore) setIsLoading(false); })
      .catch(() => { if (!ignore) setIsLoading(false); });
    return () => { ignore = true; };
  }, [activeDrawer]);

  function openDrawer(next: NonNullable<ActiveDrawer>) {
    // 既に同じ対象を開いているときは何もしない（無意味なリフェッチとチラつきの防止）
    if (activeDrawer && activeDrawer.kind === next.kind && activeDrawer.id === next.id) return;
    // 開いた直後に前回の別種コンテンツが1ペイント見えないよう、即座にリセットする
    setShopData(null);
    setUserData(null);
    setGuestData(null);
    setIsLoading(true);
    setActiveDrawer(next);
  }

  const activeKey = activeDrawer ? `${activeDrawer.kind}:${activeDrawer.id}` : null;

  const title = isLoading
    ? '読み込み中…'
    : shopData
      ? <ShopDrawerTitle shop={shopData} />
      : userData
        ? <PersonDrawerTitle name={userData.user.displayName} role={<RoleBadge role={userData.user.role} />} />
        : guestData
          ? guestData.name ?? 'ゲスト詳細'
          : '詳細';

  return (
    <>
      {/* 絞り込み（チャネル / ステータス / フリーワード） */}
      <section className="card px-4 py-3">
        <div className="w-full space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {CHANNEL_OPTIONS.map((opt) => {
                const isActive = channel === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setChannel(isActive ? null : opt.value)}
                    className={[
                      'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-2xs font-semibold transition-colors',
                      isActive
                        ? opt.activeClassName
                        : 'border-ink/15 bg-white text-ink/60 hover:border-ink/40 hover:text-ink',
                    ].join(' ')}
                  >
                    {opt.icon}
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <label className="relative flex items-center">
              <Search size={13} className="pointer-events-none absolute left-2 text-ink/30" />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="名前・メール・店舗名"
                className="form-input w-56 !pl-7 py-1 text-xs"
              />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {ADMIN_STATUS_OPTIONS.map((opt) => {
              const isActive = status === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setStatus(isActive ? null : opt.value)}
                  className={[
                    'inline-flex items-center gap-1 px-1 py-0.5 text-2xs font-semibold transition-colors',
                    isActive ? opt.text : 'text-ink/35 hover:text-ink/60',
                  ].join(' ')}
                >
                  {isActive && <span className="inline-block h-1 w-1 shrink-0 rounded-full bg-current" />}
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="card">
        {filtered.length === 0 ? (
          <EmptyState message="該当する応募がありません" />
        ) : (
          <div className="overflow-x-auto rounded-[inherit]">
            <table className="w-full table-fixed text-sm">
              <thead>
                <tr className="border-b border-ink/10 bg-white">
                  <th className="th w-[8%] text-left">応募日時</th>
                  <th className="th w-[8%] text-left">種別</th>
                  <th className="th w-[26%]">店舗 / 求人</th>
                  <th className="th w-[16%]">名前</th>
                  <th className="th w-[30%] text-left">メッセージ</th>
                  <th className="th w-[12%] text-center whitespace-nowrap">ステータス</th>
                </tr>
              </thead>
              <ApplicationsTableBody
                applications={filtered}
                onShopClick={(id) => openDrawer({ kind: 'shop', id })}
                onUserClick={(id) => openDrawer({ kind: 'user', id })}
                onGuestClick={(param) => openDrawer({ kind: 'guest', id: param })}
                onStatusChanged={(id, next) =>
                  setStatusOverrides((prev) => new Map(prev).set(id, next))
                }
                openEntity={activeDrawer}
                favoriteShopIds={[...favIds]}
              />
            </table>
          </div>
        )}

        <div className="border-t border-ink/5 px-4 py-3 text-xs text-ink/40">
          {hasFilter ? `絞り込み: ${filtered.length} 件 / 全 ${applications.length} 件` : `${applications.length} 件`}
        </div>
      </section>

      <Drawer
        activeId={activeKey}
        onClose={() => setActiveDrawer(null)}
        title={title}
        headerAction={
          shopData ? <ShopDrawerDetailButton shop={shopData} />
          : userData ? <PersonLastActive lastActiveAt={userData.user.lastActiveAt} />
          : undefined
        }
      >
        {isLoading ? (
          <div className="p-6 text-sm text-ink/40">読み込み中…</div>
        ) : shopData ? (
          <ShopDrawerContent key={activeKey} shop={shopData} onShopSaved={(patch) => setShopData((prev) => prev ? { ...prev, ...patch } : prev)} />
        ) : userData ? (
          <UserDrawerContent key={activeKey} user={userData.user} memos={userData.memos} />
        ) : guestData ? (
          <GuestDrawerContent key={activeKey} guest={guestData} />
        ) : (
          <div className="p-6 text-sm text-ink/40">情報が見つかりません</div>
        )}
      </Drawer>
    </>
  );
}
