'use client';

import { DrawerLink } from '@/app/admin/_components/drawer-link';
import { FavShopStar } from '@/app/admin/_components/shop-favorite-star';

import type React from 'react';
import { useState, useRef, useEffect } from 'react';
import { PanelRightOpen, Globe, Phone, MessageCircle } from 'lucide-react';
import type { ApplicationListItem, ApplicationChannel, ApplicationType } from '@/lib/services/applications';
import type { AdminStatusValue } from '@/lib/constants/application-status';
import { StatusSelect } from './status-select';

export const CHANNEL_BADGE: Record<ApplicationChannel, { label: string; icon: React.ReactElement; className: string }> = {
  web:  { label: 'メール', icon: <Globe size={12} strokeWidth={1.5} />, className: 'bg-blue-50 text-blue-600' },
  tel:  { label: 'TEL',    icon: <Phone size={12} strokeWidth={1.5} />, className: 'bg-amber-50 text-amber-600' },
  line: { label: 'LINE',   icon: <MessageCircle size={12} strokeWidth={1.5} />, className: 'bg-green-50 text-green-600' },
};

export function resolveChannel(appType: ApplicationType): ApplicationChannel {
  if (appType.startsWith('web')) return 'web';
  if (appType.startsWith('tel')) return 'tel';
  return 'line';
}

function formatDate(iso: string | null): string | null {
  if (!iso) return null;
  return new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(iso));
}

export function ApplicationsTableBody({
  applications,
  onShopClick,
  onUserClick,
  onGuestClick,
  onStatusChanged,
  openEntity,
  favoriteShopIds,
}: {
  applications: ApplicationListItem[];
  onShopClick?: (shopId: string) => void;
  onUserClick?: (userId: string) => void;
  onGuestClick?: (param: string) => void;
  /** ステータスセルの保存成功時（親のクライアントフィルタ state と連動） */
  onStatusChanged?: (applicationId: string, status: AdminStatusValue) => void;
  /** ドロワーで開いている対象（トリガーのハイライト用・同一対象の全行が点灯） */
  openEntity?: { kind: 'shop' | 'user' | 'guest'; id: string } | null;
  /** 閲覧者のお気に入り店舗 ID（店舗セルの★表示用） */
  favoriteShopIds?: string[];
}) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const lastClickedIndexRef = useRef<number | null>(null);
  const tbodyRef = useRef<HTMLTableSectionElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (tbodyRef.current && !tbodyRef.current.contains(e.target as Node)) {
        setSelectedIds(new Set());
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function handleRowClick(id: string, index: number, e: React.MouseEvent) {
    if (e.shiftKey && lastClickedIndexRef.current !== null) {
      const start = Math.min(lastClickedIndexRef.current, index);
      const end = Math.max(lastClickedIndexRef.current, index);
      const rangeIds = applications.slice(start, end + 1).map((a) => a.id);
      setSelectedIds(new Set(rangeIds));
    } else if (e.ctrlKey || e.metaKey) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
      lastClickedIndexRef.current = index;
    } else {
      setSelectedIds((prev) => prev.has(id) ? new Set() : new Set([id]));
      lastClickedIndexRef.current = index;
    }
  }

  return (
    <tbody ref={tbodyRef}>
      {applications.map((app, index) => {
        const isSelected = selectedIds.has(app.id);
        const channel = resolveChannel(app.appType);
        const badge = CHANNEL_BADGE[channel];

        return (
          <tr
            key={app.id}
            onClick={(e) => handleRowClick(app.id, index, e)}
            className={[
              'select-none border-b border-ink/5',
              isSelected ? 'bg-yellow-200/60' : 'hover:bg-ink/[0.04]',
            ].join(' ')}
          >
            {/* 応募日時 */}
            <td className="td !pr-1 whitespace-nowrap">
              {formatDate(app.createdAt)}
            </td>

            {/* 種別バッジ */}
            <td className="td !pl-1 whitespace-nowrap">
              <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-2xs font-semibold ${badge.className}`}>
                {badge.icon}{badge.label}
              </span>
            </td>

            {/* 店舗 / 求人 → 店舗ドロワー */}
            <td className="td overflow-hidden">
              {app.shopId && onShopClick ? (
                <DrawerLink
                  href={`/admin/shops`}
                  onOpen={() => onShopClick(app.shopId!)}
                  active={openEntity?.kind === 'shop' && openEntity.id === app.shopId}
                  className="group/shop inline-flex flex-col items-start gap-0.5 text-left"
                >
                  <span className={`flex items-center gap-0.5 truncate font-medium group-hover/shop:underline ${openEntity?.kind === 'shop' && openEntity.id === app.shopId ? 'underline' : ''}`}>
                    {/* お気に入り店舗は頭に★（表示専用・ドロワーの★トグルとイベントバス同期） */}
                    {favoriteShopIds?.includes(app.shopId!) && <FavShopStar className="mr-0.5" />}
                    {app.shopName}
                    {/* ドロワーで開いている対象はアイコン常時表示（全行点灯） */}
                    <PanelRightOpen size={11} className={`shrink-0 ${openEntity?.kind === 'shop' && openEntity.id === app.shopId ? 'text-ink' : 'opacity-0 group-hover/shop:opacity-100 text-ink/40'}`} />
                  </span>
                  {app.jobTitle && (
                    <span className="truncate text-xs text-ink/50">{app.jobTitle}</span>
                  )}
                </DrawerLink>
              ) : (
                <div className="flex flex-col gap-0.5">
                  <span className="block truncate font-medium">{app.shopName}</span>
                  {app.jobTitle && (
                    <span className="truncate text-xs text-ink/50">{app.jobTitle}</span>
                  )}
                </div>
              )}
            </td>

            {/* 名前 → 会員/ゲストドロワー */}
            <td className="td overflow-hidden">
              {(() => {
                const isWebOrTelGuest = app.appType === 'web_guest' || app.appType === 'tel_guest';
                const resolved = app.name ?? app.displayName
                  ?? (app.lineUserId ? 'LINE ゲスト' : isWebOrTelGuest ? 'ゲスト' : null);
                const nameContent = resolved ?? <span className="text-ink/30">名前なし</span>;
                const memberBadge = app.userId ? (
                  <span className="h-2 w-2 shrink-0 rounded-full bg-orange-400" />
                ) : null;
                const ipLine = (
                  <span className="text-xs text-ink/40">
                    {app.ipAddress ? `（${app.ipAddress}）` : '（IPアドレス不明）'}
                  </span>
                );

                if (app.userId && onUserClick) {
                  return (
                    <DrawerLink
                      href={`/admin/applications`}
                      onOpen={() => onUserClick(app.userId!)}
                      active={openEntity?.kind === 'user' && openEntity.id === app.userId}
                      className={`group/name flex items-center gap-0.5 text-left font-medium hover:underline ${openEntity?.kind === 'user' && openEntity.id === app.userId ? 'underline' : ''}`}
                    >
                      <span className="truncate">{nameContent}</span>
                      {memberBadge}
                      <PanelRightOpen size={12} className={`shrink-0 ${openEntity?.kind === 'user' && openEntity.id === app.userId ? 'text-ink' : 'opacity-0 group-hover/name:opacity-100 text-ink/40'}`} />
                    </DrawerLink>
                  );
                }
                if (app.lineUserId && onGuestClick) {
                  return (
                    <div className="flex flex-col gap-0.5">
                      <DrawerLink
                        href={`/admin/applications`}
                        onOpen={() => onGuestClick(`line:${app.lineUserId}`)}
                        active={openEntity?.kind === 'guest' && openEntity.id === `line:${app.lineUserId}`}
                        className={`group/name flex items-center gap-0.5 text-left font-medium hover:underline ${openEntity?.kind === 'guest' && openEntity.id === `line:${app.lineUserId}` ? 'underline' : ''}`}
                      >
                        <span className="truncate">{nameContent}</span>
                        <PanelRightOpen size={12} className={`shrink-0 ${openEntity?.kind === 'guest' && openEntity.id === `line:${app.lineUserId}` ? 'text-ink' : 'opacity-0 group-hover/name:opacity-100 text-ink/40'}`} />
                      </DrawerLink>
                      {ipLine}
                    </div>
                  );
                }
                if (isWebOrTelGuest && onGuestClick) {
                  const prefix = app.appType === 'web_guest' ? 'webguest' : 'telguest';
                  return (
                    <div className="flex flex-col gap-0.5">
                      <DrawerLink
                        href={`/admin/applications`}
                        onOpen={() => onGuestClick(`${prefix}:${app.id}`)}
                        active={openEntity?.kind === 'guest' && openEntity.id === `${prefix}:${app.id}`}
                        className={`group/name flex items-center gap-0.5 text-left font-medium hover:underline ${openEntity?.kind === 'guest' && openEntity.id === `${prefix}:${app.id}` ? 'underline' : ''}`}
                      >
                        <span className="truncate">{nameContent}</span>
                        <PanelRightOpen size={12} className={`shrink-0 ${openEntity?.kind === 'guest' && openEntity.id === `${prefix}:${app.id}` ? 'text-ink' : 'opacity-0 group-hover/name:opacity-100 text-ink/40'}`} />
                      </DrawerLink>
                      {ipLine}
                    </div>
                  );
                }
                return (
                  <div className="flex flex-col gap-0.5">
                    <span className="block truncate font-medium">{nameContent}</span>
                    {!app.userId && ipLine}
                  </div>
                );
              })()}
            </td>

            {/* メッセージ（応募フォームの任意メッセージ・電話受付の控え） */}
            <td className="td overflow-hidden">
              {app.message?.trim() ? (
                <span className="line-clamp-2 text-sm leading-relaxed text-ink/70">{app.message}</span>
              ) : (
                <span className="text-ink/30">-</span>
              )}
            </td>

            {/* ステータス（インライン変更・詳細ページ廃止に伴い一覧セルで直接操作） */}
            <td className="td whitespace-nowrap text-center">
              <StatusSelect
                applicationId={app.id}
                value={app.status}
                onChanged={(id, status) => onStatusChanged?.(id, status)}
              />
            </td>
          </tr>
        );
      })}
    </tbody>
  );
}
