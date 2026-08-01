'use client';

// 求人一覧テーブル（元 editor-job-table.tsx の移植）。
// デモでは求人エディタ詳細ページが無いため、タイトル・更新日時はプレーン表示・「詳細 >」カラムは
// 削除し、応募数・レビュー数もリンクなしのカウント表示にしている（店舗名 → ドロワーは維持）。

import type React from 'react';
import { useState, useRef, useEffect } from 'react';
import { AdminLink as Link } from '@/components/admin-link';
import { PanelRightOpen } from 'lucide-react';
import { effectiveStatus, STATUS_LABEL, STATUS_BADGE } from './job-status';
import { AreaBadge, AreaNoneBadge } from '@/components/ui/area-badge';
import { DrawerLink } from '@/app/admin/_components/drawer-link';
import { useShopFavorites, ShopFavoriteStarCell } from '@/app/admin/_components/shop-favorite-star';
import type { EditableJob } from '@/lib/services/editor';

/** 一覧1行分（元は app/admin/types.ts に定義。デモではこのページ専用のためここに置く） */
export type JobRowItem = EditableJob & {
  areaName:     string | null;
  areaSlug:     string | null;
  /** バッジ配色キー（ルートまで解決済み） */
  areaRootSlug: string | null;
};

export type SortCol = 'status' | 'title' | 'shop' | 'updated_at' | 'published_at' | 'creator';
export type SortDir = 'asc' | 'desc';

function sortUrl(col: SortCol, currentCol: SortCol, currentDir: SortDir, extra: Record<string, string> = {}) {
  const next = new URLSearchParams({
    ...extra,
    sort: col,
    dir: currentCol === col && currentDir === 'asc' ? 'desc' : 'asc',
  });
  return `/admin/jobs?${next.toString()}`;
}

function SortTh({ col, label, currentCol, currentDir, extra, className }: {
  col: SortCol; label: string;
  currentCol: SortCol; currentDir: SortDir;
  extra?: Record<string, string>;
  className?: string;
}) {
  const active = currentCol === col;
  const arrow  = active ? (currentDir === 'asc' ? ' ↑' : ' ↓') : '';
  return (
    <th className={className ?? 'th whitespace-nowrap'}>
      <Link
        href={sortUrl(col, currentCol, currentDir, extra)}
        className={active ? 'text-ink' : 'text-ink/40 hover:text-ink'}
      >
        {label}{arrow}
      </Link>
    </th>
  );
}

// JST 固定で「M/D HH:mm」を返す（ローカル TZ 依存だと hydration mismatch になるため +9h 固定変換）
function fmtDateTime(iso: string) {
  const d = new Date(new Date(iso).getTime() + 9 * 60 * 60 * 1000);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

type Props = {
  jobs:        JobRowItem[];
  sortCol:     SortCol;
  sortDir:     SortDir;
  extraParams: Record<string, string>;
  onShopClick: (shopId: string) => void;
  /** ドロワーで開いている店舗 ID（トリガーのハイライト用・同一店舗の全行が点灯） */
  openShopId?: string | null;
  /** 閲覧者のお気に入り店舗 ID（★カラム用） */
  favoriteShopIds?: string[];
};

export function EditorJobTable({ jobs, sortCol, sortDir, extraParams, onShopClick, openShopId, favoriteShopIds = [] }: Props) {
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
      const rangeIds = jobs.slice(start, end + 1).map((j) => j.id);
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

  if (jobs.length === 0) {
    return (
      <div className="card py-12 text-center text-sm text-ink/40">
        求人が登録されていません
      </div>
    );
  }

  return (
    <section ref={sectionRef} className="card overflow-x-auto">
      {/* min-w はお気に入り数（80px）・★カラム（28px）を含む10カラム分 */}
      <table className="w-full min-w-[1040px] table-fixed text-sm">
        <colgroup>
          <col style={{ width: '76px',  minWidth: '76px'  }} />
          <col style={{ width: '80px', minWidth: '80px' }} />
          {/* お気に入り★（極小） */}
          <col style={{ width: '28px', minWidth: '28px' }} />
          <col style={{ width: '240px', minWidth: '240px' }} />
          <col style={{ minWidth: '120px' }} />
          <col style={{ width: '80px',  minWidth: '80px'  }} />
          <col style={{ width: '60px',  minWidth: '60px'  }} />
          <col style={{ width: '80px',  minWidth: '80px'  }} />
          <col style={{ width: '240px', minWidth: '240px' }} />
          <col style={{ width: '96px',  minWidth: '96px'  }} />
        </colgroup>
        <thead>
          <tr className="border-b border-ink/10">
            <SortTh col="status"     label="ステータス"   currentCol={sortCol} currentDir={sortDir} extra={extraParams} className="th px-2 whitespace-nowrap text-center" />
            <th className="th pl-2 pr-1 whitespace-nowrap">エリア</th>
            {/* お気に入り★（カラム名は空欄） */}
            <th className="th px-1"></th>
            <th className="th pl-1 whitespace-nowrap">
              <Link
                href={sortUrl('shop', sortCol, sortDir, extraParams)}
                className={sortCol === 'shop' ? 'text-ink' : 'text-ink/40 hover:text-ink'}
              >
                店舗名{sortCol === 'shop' ? (sortDir === 'asc' ? ' ↑' : ' ↓') : ''}
              </Link>
            </th>
            <SortTh col="title"      label="求人タイトル" currentCol={sortCol} currentDir={sortDir} extra={extraParams} />
            <th className="th px-2 whitespace-nowrap">お気に入り</th>
            <th className="th px-2 whitespace-nowrap">応募</th>
            <th className="th px-2 whitespace-nowrap">レビュー</th>
            <SortTh col="creator"    label="作成者"       currentCol={sortCol} currentDir={sortDir} extra={extraParams} className="th px-2 whitespace-nowrap" />
            <SortTh col="updated_at" label="更新日時"     currentCol={sortCol} currentDir={sortDir} extra={extraParams} className="th px-2 whitespace-nowrap" />
          </tr>
        </thead>
        <tbody>
          {jobs.map((job, index) => {
            const status     = effectiveStatus(job);
            const isSelected = selectedIds.has(job.id);
            return (
              <tr
                key={job.id}
                onClick={(e) => handleRowClick(job.id, index, e)}
                className={[
                  'group/row select-none border-b border-ink/8 last:border-0 transition-colors',
                  isSelected ? 'bg-yellow-200/60' : 'hover:bg-ink/[0.03]',
                ].join(' ')}
              >
                {/* ステータス */}
                <td className="td px-2 whitespace-nowrap text-center">
                  <span className={`text-xs font-medium ${STATUS_BADGE[status]}`}>{STATUS_LABEL[status]}</span>
                </td>

                {/* エリア */}
                <td className="td overflow-hidden whitespace-nowrap pl-2 pr-1">
                  {job.areaSlug
                    ? <AreaBadge slug={job.areaSlug} name={job.areaName ?? undefined} rootSlug={job.areaRootSlug ?? undefined} grand={false} className="max-w-full" omitSuffix />
                    : <AreaNoneBadge />}
                </td>

                {/* お気に入り★（済=常時表示・未=行ホバーで☆・クリックでトグル・同一店舗の全行同期） */}
                <td className="td px-1" onClick={(e) => e.stopPropagation()}>
                  <ShopFavoriteStarCell shopId={job.shopId} favorited={favIds.has(job.shopId)} onToggle={toggleFavorite} />
                </td>

                {/* 店舗名 → ドロワー */}
                <td className="td overflow-hidden whitespace-nowrap pl-1">
                  {/* ドロワーで開いている店舗は濃色+アイコン常時表示（開いている対象の目印・全行点灯） */}
                  <DrawerLink
                    href={`/admin/shops/${job.shopId}`}
                    onOpen={() => onShopClick(job.shopId)}
                    active={job.shopId === openShopId}
                    className={`group/shop inline-flex min-w-0 max-w-full items-center gap-0.5 rounded hover:text-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30 ${job.shopId === openShopId ? 'text-ink underline' : 'text-ink/60'}`}
                  >
                    <span className="truncate">{job.shopName}</span>
                    <PanelRightOpen size={12} className={`shrink-0 ${job.shopId === openShopId ? 'text-ink' : 'opacity-0 group-hover/shop:opacity-100 text-ink/40'}`} />
                  </DrawerLink>
                </td>

                {/* 求人タイトル（デモでは詳細ページが無いためプレーン表示） */}
                <td className="td whitespace-nowrap">
                  <span
                    className="inline-block max-w-full truncate font-medium"
                    title={job.title}
                  >
                    {job.title}
                  </span>
                </td>

                {/* お気に入り数（求人単位・表示のみ） */}
                <td className="td px-2 whitespace-nowrap text-center tabular-nums">
                  {job.favoriteCount > 0 ? (
                    <span className="text-ink/70">{job.favoriteCount}</span>
                  ) : (
                    <span className="text-ink/30">0</span>
                  )}
                </td>

                {/* 応募数（デモではカウント表示のみ・応募管理への絞り込みリンクは持たない） */}
                <td className="td px-2 whitespace-nowrap text-center tabular-nums">
                  {job.applicationCount > 0 ? (
                    <span className="text-ink/70">{job.applicationCount}</span>
                  ) : (
                    <span className="text-ink/30">0</span>
                  )}
                </td>

                {/* レビュー数（店舗単位・表示のみ） */}
                <td className="td px-2 whitespace-nowrap text-center tabular-nums">
                  {job.reviewCount > 0 ? (
                    <span className="text-ink/70">{job.reviewCount}</span>
                  ) : (
                    <span className="text-ink/30">0</span>
                  )}
                </td>

                {/* 作成者 */}
                <td className="td px-2 overflow-hidden text-ink/60">
                  {job.creatorName
                    ? <span className="block truncate">{job.creatorName}</span>
                    : <span className="text-ink/30">—</span>}
                </td>

                {/* 更新日時 */}
                <td className="td px-2 whitespace-nowrap tabular-nums">
                  <span className="text-ink/40">{fmtDateTime(job.updatedAt)}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
