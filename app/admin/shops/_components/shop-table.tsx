'use client';

import type React from 'react';
import { useState, useRef, useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { PanelRightOpen, AlertTriangle, Phone, Globe, MessageCircle, Copy, Check } from 'lucide-react';
import { DrawerLink } from '@/app/admin/_components/drawer-link';
import { useShopFavorites, ShopFavoriteStarCell } from '@/app/admin/_components/shop-favorite-star';
import { StatusDot } from '@/components/ui/status-dot';
import { shopDot, shopPriority, DOT_CLASS, DOT_TITLE } from '@/lib/utils/shop-status';
import { AreaBadge, AreaNoneBadge } from '@/components/ui/area-badge';

import type { JobRow, ShopRow } from '@/app/admin/types';

export type { JobRow, ShopRow };

export type SortCol = 'status' | 'name' | 'prefecture' | 'updated_at';
export type SortDir = 'asc' | 'desc';

/** ソートヘッダー。デモは静的エクスポートのため URL ではなくコールバックでソート状態を切り替える */
function SortTh({ col, label, currentCol, currentDir, onSort, className }: {
  col: SortCol; label: string;
  currentCol: SortCol; currentDir: SortDir;
  onSort: (col: SortCol) => void;
  className?: string;
}) {
  const active = currentCol === col;
  const arrow  = active ? (currentDir === 'asc' ? ' ↑' : ' ↓') : '';
  return (
    <th className={['th', className].filter(Boolean).join(' ')}>
      <button
        type="button"
        onClick={() => onSort(col)}
        className={active ? 'text-ink' : 'text-ink/40 hover:text-ink'}
      >
        {label}{arrow}
      </button>
    </th>
  );
}

// 同時に1枚だけ表示するための調停。別のアイコンにホバーした瞬間、
// 前のポップは閉じ猶予（150ms）を待たずに即閉じる
let closeActiveContactHover: (() => void) | null = null;

// 連絡先アイコンのホバーカード（黒地ポップ+値リンクで遷移可能）。
// ポップ側にもマウスが乗れるよう、離脱から 150ms の猶予をおいて閉じる
function ContactHover({ children, label, value, href, copyValue }: {
  children: ReactNode;
  label: string;
  value: string;
  href: string;
  /** コピーする値（未指定は value） */
  copyValue?: string;
}) {
  const [visible, setVisible] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const ref = useRef<HTMLSpanElement>(null);
  const hideTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  // 調停用の安定した自己クローズ関数（マウント時に一度だけ設定・render 中の ref アクセスを避ける）
  const selfCloseRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    selfCloseRef.current = () => setVisible(false);
  }, []);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current !== null) window.clearTimeout(hideTimerRef.current);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      if (closeActiveContactHover === selfCloseRef.current) closeActiveContactHover = null;
    };
  }, []);

  function handleCopy() {
    void navigator.clipboard?.writeText(copyValue ?? value).then(() => {
      setCopied(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1500);
    });
  }

  function show() {
    if (hideTimerRef.current !== null) { window.clearTimeout(hideTimerRef.current); hideTimerRef.current = null; }
    // 他のポップが開いていたら即閉じる（2枚以上同時に開かない）
    if (closeActiveContactHover && closeActiveContactHover !== selfCloseRef.current) closeActiveContactHover();
    closeActiveContactHover = selfCloseRef.current;
    const r = ref.current?.getBoundingClientRect();
    if (r) setPos({ top: r.top, left: r.left + r.width / 2 });
    setVisible(true);
  }
  function hide() {
    setVisible(false);
    if (closeActiveContactHover === selfCloseRef.current) closeActiveContactHover = null;
  }

  function scheduleHide() {
    hideTimerRef.current = window.setTimeout(() => {
      hide();
    }, 150);
  }

  const external = href.startsWith('http');
  const triggerLabel = `${label}: ${value}`;

  return (
    <span
      ref={ref}
      className="inline-flex"
      onMouseEnter={show}
      onMouseLeave={scheduleHide}
      onClick={(e) => e.stopPropagation()}
    >
      <a
        href={href}
        target={external ? '_blank' : undefined}
        rel={external ? 'noopener noreferrer' : undefined}
        aria-label={triggerLabel}
        className="inline-flex rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30"
        onFocus={show}
        onBlur={scheduleHide}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </a>
      {visible && createPortal(
        <span
          className="fixed z-[200] w-max max-w-[280px] break-all rounded bg-ink px-2.5 py-1.5 leading-snug text-white shadow-md"
          style={{ fontSize: '11px', top: pos.top - 8, left: pos.left, transform: 'translateX(-50%) translateY(-100%)' }}
          onMouseEnter={show}
          onMouseLeave={scheduleHide}
        >
          <span className="inline-flex max-w-full items-center gap-2">
            <span className="min-w-0 break-all">
              <span className="text-white/60">{label}: </span>
              <a
                href={href}
                target={external ? '_blank' : undefined}
                rel={external ? 'noopener noreferrer' : undefined}
                className="underline underline-offset-2 hover:text-white/80"
                onClick={(e) => e.stopPropagation()}
              >
                {value}
              </a>
            </span>
            {/* 値のクリップボードコピー（右端・1.5秒チェック表示） */}
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); handleCopy(); }}
              aria-label={`${label}をコピー`}
              className="shrink-0 text-white/60 transition-colors hover:text-white"
            >
              {copied
                ? <Check size={13} strokeWidth={2.5} className="text-emerald-400" />
                : <Copy size={13} strokeWidth={2} />}
            </button>
          </span>
        </span>,
        document.body,
      )}
    </span>
  );
}

// JST 固定で「M/D HH:mm」を返す（ローカル TZ 依存だと hydration mismatch になるため +9h 固定変換）
function fmt(iso: string) {
  const d = new Date(new Date(iso).getTime() + 9 * 60 * 60 * 1000);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

type Props = {
  shops:        ShopRow[];
  sortCol:      SortCol;
  sortDir:      SortDir;
  /** ソートヘッダークリック（クライアント state でソートを切り替える） */
  onSort:       (col: SortCol) => void;
  onSelectShop?: (shopId: string | null) => void;
  /** ドロワーで開いている店舗 ID（トリガーのハイライト用・同一店舗の全行が点灯） */
  openShopId?: string | null;
  /** 閲覧者のお気に入り店舗 ID（★カラム用） */
  favoriteShopIds?: string[];
};

export function ShopTable({ shops, sortCol, sortDir, onSort, onSelectShop, openShopId, favoriteShopIds = [] }: Props) {
  const { favIds, toggle: toggleFavorite } = useShopFavorites(favoriteShopIds);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const lastClickedIndexRef = useRef<number | null>(null);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (sectionRef.current && !sectionRef.current.contains(e.target as Node)) {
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
      const rangeIds = shops.slice(start, end + 1).map((s) => s.id);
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

  function openShopDrawer(shopId: string) {
    onSelectShop?.(shopId);
  }

  return (
    <section ref={sectionRef} className="card overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-ink/10">
            <th className="th pr-1 w-[80px] whitespace-nowrap">エリア</th>
            {/* お気に入り★（カラム名は空欄・極小幅） */}
            <th className="th w-6 px-1"></th>
            <th className="th pl-1 w-[480px]">
              <button
                type="button"
                onClick={() => onSort('name')}
                className={sortCol === 'name' ? 'text-ink' : 'text-ink/40 hover:text-ink'}
              >
                店舗名{sortCol === 'name' ? (sortDir === 'asc' ? ' ↑' : ' ↓') : ''}
              </button>
            </th>
            <SortTh col="prefecture" label="所在地" currentCol={sortCol} currentDir={sortDir} onSort={onSort} className="min-w-[120px] whitespace-nowrap" />
            <th className="th whitespace-nowrap">応募受付先</th>
            <th className="th min-w-[88px] whitespace-nowrap">作成者</th>
            <SortTh col="updated_at" label="更新日時" currentCol={sortCol} currentDir={sortDir} onSort={onSort} className="min-w-[88px] whitespace-nowrap" />
          </tr>
        </thead>
        <tbody>
          {shops.map((shop, index) => {
            const jobs           = shop.jobs ?? [];
            const activeJobCount = jobs.filter((j) => !j.deleted_at).length;
            const dot            = shopDot(jobs);
            const grayout        = shopPriority(jobs) === 5;
            const isSelected     = selectedIds.has(shop.id);

            // デモに詳細ページはない（DrawerLink はアンカーの体裁用に href を要求する）
            const detailHref = `/admin/shops/${shop.id}`;

            return (
              <tr
                key={shop.id}
                onClick={(e) => handleRowClick(shop.id, index, e)}
                className={[
                  'group/row select-none border-b border-ink/8 last:border-0 transition-colors',
                  isSelected        ? 'bg-yellow-200/60' : 'hover:bg-ink/[0.03]',
                  grayout           ? 'opacity-40'       : '',
                ].join(' ')}
              >
                {/* エリア */}
                <td className="td overflow-hidden pr-1">
                  {shop.areaSlugs.length > 0 ? (
                    <div className="flex min-w-0 gap-1">
                      {shop.areaSlugs.map((slug, i) => (
                        <AreaBadge key={slug} slug={slug} name={shop.areaNames[i]} rootSlug={shop.areaRootSlugs[i] ?? undefined} grand={false} className="min-w-0 shrink" omitSuffix />
                      ))}
                    </div>
                  ) : (
                    <AreaNoneBadge />
                  )}
                </td>

                {/* お気に入り★（済=常時表示・未=行ホバーで☆・クリックでトグル） */}
                <td className="td px-1" onClick={(e) => e.stopPropagation()}>
                  <ShopFavoriteStarCell shopId={shop.id} favorited={favIds.has(shop.id)} onToggle={toggleFavorite} />
                </td>

                {/* 店舗名 → ドロワー */}
                <td className="td max-w-[240px] overflow-hidden pl-1">
                  <div className="flex min-w-0 items-center overflow-hidden">
                    <DrawerLink
                      href={detailHref}
                      onOpen={() => openShopDrawer(shop.id)}
                      active={shop.id === openShopId}
                      className={`group/name inline-flex min-w-0 max-w-full items-center gap-1 rounded text-left font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30 ${shop.id === openShopId ? 'underline' : ''}`}
                      title={shop.name}
                    >
                      <span className="truncate">{shop.name}</span>
                      {dot && (
                        <StatusDot colorClass={DOT_CLASS[dot]} title={DOT_TITLE[dot]} />
                      )}
                      {/* ドロワーで開いている店舗はアイコンを常時表示（開いている対象の目印） */}
                      <PanelRightOpen size={12} className={`shrink-0 ${shop.id === openShopId ? 'text-ink' : 'opacity-0 group-hover/name:opacity-100 text-ink/40'}`} />
                    </DrawerLink>
                    {activeJobCount === 0 && (
                      <span className="ml-2 shrink-0 inline-flex items-center gap-0.5 text-xs font-normal text-amber-500">
                        <AlertTriangle size={12} className="shrink-0" />
                        求人が登録されていません
                      </span>
                    )}
                  </div>
                </td>

                {/* 所在地（詳細ページはデモ対象外のためプレーンテキスト） */}
                <td className="td text-ink/60">
                  <span
                    className="inline-block max-w-full truncate"
                    title={[shop.prefecture, shop.city, shop.address_line1, shop.address_line2].filter(Boolean).join(' ')}
                  >
                    {[shop.prefecture, shop.city, shop.address_line1, shop.address_line2].filter(Boolean).join(' ') || '—'}
                  </span>
                </td>

                {/* 連絡先アイコン（TEL / メール / LINE）。
                    ホバーで値のポップアップ+リンク遷移（一覧データのみ・追加リクエストなし） */}
                <td className="td">
                  <div className="flex items-center gap-2">
                    {shop.tel ? (
                      <ContactHover label="TEL" value={shop.tel} href={`tel:${shop.tel}`}>
                        <Phone size={14} strokeWidth={1.5} className="text-amber-500" aria-hidden="true" />
                      </ContactHover>
                    ) : (
                      <Phone size={14} strokeWidth={1.5} className="text-ink/20" aria-hidden="true" />
                    )}
                    {shop.notification_email ? (
                      <ContactHover label="メール" value={shop.notification_email} href={`mailto:${shop.notification_email}`}>
                        <Globe size={14} strokeWidth={1.5} className="text-blue-500" aria-hidden="true" />
                      </ContactHover>
                    ) : (
                      <Globe size={14} strokeWidth={1.5} className="text-ink/20" aria-hidden="true" />
                    )}
                    {/* LINE は線の着色でなく吹き出しを塗りつぶし（fill-current） */}
                    {shop.line_direct_url ? (
                      <ContactHover label="LINE" value={shop.line_direct_url} href={shop.line_direct_url}>
                        <MessageCircle size={14} strokeWidth={1.5} className="fill-green-500 text-green-500" aria-hidden="true" />
                      </ContactHover>
                    ) : (
                      <MessageCircle size={14} strokeWidth={1.5} className="fill-ink/20 text-ink/20" aria-hidden="true" />
                    )}
                  </div>
                </td>

                {/* 作成者 */}
                <td className="td text-ink/60">
                  {shop.profiles?.display_name ?? <span className="text-ink/30">—</span>}
                </td>

                {/* 更新日時 */}
                <td className="td whitespace-nowrap tabular-nums">
                  <span className="text-ink/60">{fmt(shop.updated_at)}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
