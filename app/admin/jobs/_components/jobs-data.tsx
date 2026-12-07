'use client';

// 求人一覧のファセット計算 + 絞り込み + ソート（元 jobs-data.tsx の移植）。
// 静的エクスポートのため searchParams のサーバー処理は行わず、すべてクライアント側で
// useSearchParams から読んで計算する（呼び出し側で <Suspense> に包むこと）。
// データ（全12件の JobRowItem）はビルド時に page.tsx が組み立てて props で渡す。
// デモでは承認申請（reviewRequestedAt）・ページングは持たない。

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { getAreaAncestors } from '@/lib/constants/areas';
import type { AreaDefWithId } from '@/lib/services/areas';
import type { CreatorOption } from '@/lib/services/users';
import type { Genre, ConditionEditorGroup, PrTag } from '@/lib/services/editor';
import { getRailCompany, getRailLine, getLinesForStation, getCompanyForLine } from '@/lib/constants/rail';
import { STATUS_PRIORITY, effectiveStatus } from './job-status';
import { JobsTableWithDrawer } from './jobs-table-with-drawer';
import { AdminFilterBar, type FilterDef } from './admin-filter-bar';
import type { JobRowItem, SortCol, SortDir } from './editor-job-table';
import { readFavoriteShopIds } from '@/app/admin/_components/favorite-shop-ids';

const SORT_COLS: SortCol[] = ['status', 'title', 'shop', 'updated_at', 'published_at', 'creator'];

function sortJobs(jobs: JobRowItem[], col: SortCol, dir: SortDir): JobRowItem[] {
  const asc = dir === 'asc' ? 1 : -1;
  return [...jobs].sort((a, b) => {
    switch (col) {
      case 'status':
        return asc * (STATUS_PRIORITY[effectiveStatus(a)] - STATUS_PRIORITY[effectiveStatus(b)]);
      case 'title':        return asc * a.title.localeCompare(b.title, 'ja');
      case 'shop':         return asc * a.shopName.localeCompare(b.shopName, 'ja');
      case 'creator':      return asc * (a.creatorName ?? '').localeCompare(b.creatorName ?? '', 'ja');
      case 'updated_at':   return asc * (a.updatedAt < b.updatedAt ? -1 : 1);
      case 'published_at': {
        if (!a.publishedAt && !b.publishedAt) return 0;
        if (!a.publishedAt) return asc;
        if (!b.publishedAt) return -asc;
        return asc * (a.publishedAt < b.publishedAt ? -1 : 1);
      }
      default:             return 0;
    }
  });
}

type Props = {
  jobs:            JobRowItem[];
  genres:          Genre[];
  conditionGroups: ConditionEditorGroup[];
  freeTags:        PrTag[];
  creators:        CreatorOption[];
  areaDefs:        AreaDefWithId[];
};

export function JobsData({ jobs: allJobs, genres, conditionGroups, freeTags, creators, areaDefs }: Props) {
  const sp = useSearchParams();

  // 閲覧者のお気に入り店舗（★カラム初期値。トグル後の同期はイベントバスが担う）
  const [favoriteShopIds] = useState(() => readFavoriteShopIds());

  const rawSortCol    = sp.get('sort') ?? 'updated_at';
  const sortCol       = (SORT_COLS.includes(rawSortCol as SortCol) ? rawSortCol : 'updated_at') as SortCol;
  const sortDir       = (sp.get('dir') === 'asc' ? 'asc' : 'desc') as SortDir;
  const filterStatus  = sp.get('status') ?? '';
  const filterCreator = sp.get('creator') ?? '';
  const filterArea    = sp.get('area') ?? '';
  const filterGenre   = sp.get('genre') ?? '';
  const filterTag     = sp.get('tag') ?? '';
  const filterQ       = sp.get('q')?.trim().toLowerCase() ?? '';
  const filterCompany = sp.get('company') ?? '';
  const filterLine    = sp.get('line') ?? '';
  const filterStation = sp.get('station') ?? '';
  const filterRail    = filterStation || filterLine || filterCompany;
  const showClosed    = sp.get('showClosed') === '1';

  const baseJobs: JobRowItem[] = showClosed ? allJobs : allJobs.filter((j) => effectiveStatus(j) !== 'closed');

  const areaById       = new Map<number, AreaDefWithId>(areaDefs.map(a => [a.id, a]));
  const areaChainByJob = new Map<string, string[]>();
  for (const j of allJobs) {
    const areaDef = j.shopAreaId != null ? areaById.get(j.shopAreaId) : undefined;
    const slug    = areaDef?.slug ?? null;
    areaChainByJob.set(j.id, slug ? getAreaAncestors(slug, areaDefs) : []);
  }

  let railStations: Set<string> | null = null;
  if (filterStation)      railStations = new Set([filterStation]);
  else if (filterLine)    railStations = new Set(getRailLine(Number(filterLine))?.stations ?? []);
  else if (filterCompany) railStations = new Set(getRailCompany(Number(filterCompany))?.lines.flatMap((l) => l.stations) ?? []);

  const tagId = Number(filterTag.slice(1));
  type FilterKey = 'status' | 'creator' | 'area' | 'genre' | 'tag' | 'q' | 'rail';
  const preds: Record<FilterKey, (j: JobRowItem) => boolean> = {
    status:  (j) => effectiveStatus(j) === filterStatus,
    creator: (j) => j.creatorId === filterCreator,
    // 'none' = エリア未割り当てのみ（⚠なしチップ）
    area:    (j) => filterArea === 'none'
      ? (areaChainByJob.get(j.id) ?? []).length === 0
      : (areaChainByJob.get(j.id) ?? []).includes(filterArea),
    genre:   (j) => String(j.shopGenreId ?? '') === filterGenre,
    tag:     (j) => (filterTag.startsWith('f') ? j.prTagIds : j.conditionIds).includes(tagId),
    q:       (j) => j.title.toLowerCase().includes(filterQ) || j.shopName.toLowerCase().includes(filterQ),
    rail:    (j) => j.stationNames.some((n) => railStations?.has(n) ?? false),
  };
  const activeKeys = (Object.keys(preds) as FilterKey[]).filter((k) => ({
    status: filterStatus, creator: filterCreator, area: filterArea, genre: filterGenre, tag: filterTag, q: filterQ, rail: filterRail,
  })[k]);

  const jobsExcept = (skip: FilterKey | null) =>
    baseJobs.filter((j) => activeKeys.every((k) => k === skip || preds[k](j)));

  const jobs: JobRowItem[] = sortJobs(jobsExcept(null), sortCol, sortDir);

  const countBy = (items: JobRowItem[], keyOf: (j: JobRowItem) => string | null) => {
    const m = new Map<string, number>();
    for (const it of items) {
      const k = keyOf(it);
      if (k) m.set(k, (m.get(k) ?? 0) + 1);
    }
    return m;
  };
  const statusCounts  = countBy(jobsExcept('status'), effectiveStatus);
  const creatorCounts = countBy(jobsExcept('creator'), (j) => j.creatorId);
  const genreCounts   = countBy(jobsExcept('genre'), (j) => (j.shopGenreId != null ? String(j.shopGenreId) : null));

  const areaCounts: Record<string, number> = {};
  for (const j of jobsExcept('area')) {
    const chain = areaChainByJob.get(j.id) ?? [];
    if (chain.length === 0) {
      // エリア未割り当ては「なし」バケツに集計（⚠なしチップの件数）
      areaCounts['none'] = (areaCounts['none'] ?? 0) + 1;
      continue;
    }
    for (const slug of chain) {
      areaCounts[slug] = (areaCounts[slug] ?? 0) + 1;
    }
  }

  const tagCounts = new Map<string, number>();
  for (const j of jobsExcept('tag')) {
    for (const id of j.conditionIds) tagCounts.set(`c${id}`, (tagCounts.get(`c${id}`) ?? 0) + 1);
    for (const id of j.prTagIds)     tagCounts.set(`f${id}`, (tagCounts.get(`f${id}`) ?? 0) + 1);
  }

  const railCounts: Record<string, number> = {};
  for (const j of jobsExcept('rail')) {
    const lineCds = new Set<number>();
    for (const name of new Set(j.stationNames)) {
      railCounts[`s${name}`] = (railCounts[`s${name}`] ?? 0) + 1;
      for (const cd of getLinesForStation(name)) lineCds.add(cd);
    }
    const companyCds = new Set<number>();
    for (const cd of lineCds) {
      railCounts[`l${cd}`] = (railCounts[`l${cd}`] ?? 0) + 1;
      const cc = getCompanyForLine(cd);
      if (cc != null) companyCds.add(cc);
    }
    for (const cc of companyCds) railCounts[`c${cc}`] = (railCounts[`c${cc}`] ?? 0) + 1;
  }

  const extraParams: Record<string, string> = {};
  if (filterStatus)  extraParams.status  = filterStatus;
  if (filterCreator) extraParams.creator = filterCreator;
  if (filterArea)    extraParams.area    = filterArea;
  if (filterGenre)   extraParams.genre   = filterGenre;
  if (filterTag)     extraParams.tag     = filterTag;
  if (filterQ)       extraParams.q       = filterQ;
  if (filterCompany) extraParams.company = filterCompany;
  if (filterLine)    extraParams.line    = filterLine;
  if (filterStation) extraParams.station = filterStation;

  const filters: FilterDef[] = [
    {
      key: 'status',
      label: 'ステータス',
      options: [
        { value: 'scheduled',  label: `予約公開 (${statusCounts.get('scheduled') ?? 0})` },
        { value: 'published',  label: `公開中 (${statusCounts.get('published') ?? 0})` },
        { value: 'draft',      label: `下書き (${statusCounts.get('draft') ?? 0})` },
        { value: 'closed',     label: `終了 (${statusCounts.get('closed') ?? 0})` },
      ],
    },
    {
      key: 'creator',
      label: '作成者',
      options: creators.map((c) => {
        const count = creatorCounts.get(c.id) ?? 0;
        return { value: c.id, label: `${c.name} (${count})`, count };
      }),
    },
  ];

  const advancedFilters: FilterDef[] = [
    {
      key: 'genre',
      label: '業種',
      options: genres.map((g) => {
        const count = genreCounts.get(String(g.id)) ?? 0;
        return { value: String(g.id), label: `${g.name} (${count})`, count };
      }),
    },
    {
      key: 'tag',
      label: 'タグ',
      options: [
        ...conditionGroups.flatMap((g) =>
          g.conditions.map((c) => {
            const count = tagCounts.get(`c${c.id}`) ?? 0;
            return { value: `c${c.id}`, label: `${c.label} (${count})`, count };
          }),
        ),
        ...freeTags.map((t) => {
          const count = tagCounts.get(`f${t.id}`) ?? 0;
          return { value: `f${t.id}`, label: `${t.name} (${count})`, count };
        }),
      ],
    },
  ];

  return (
    <div className="admin-list-page space-y-4">
      {/* 見出し行（元 AdminListHeader 相当。デモでは求人追加ページが無いため右端はスペーサーのみ） */}
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-lg font-semibold">求人一覧</h1>
        {/* ボタンの有無で見出し行の縦幅が変わらないよう .btn-solid と同じ高さの不可視スペーサー */}
        <span aria-hidden className="btn-solid invisible w-0 overflow-hidden px-0">＋</span>
      </div>
      <section className="card px-4 py-3">
        <AdminFilterBar
          basePath="/admin/jobs"
          filters={filters}
          areaFilter
          areaDefs={areaDefs}
          areaCounts={areaCounts}
          advancedFilters={advancedFilters}
          searchable
          railFilter
          railCounts={railCounts}
          railInline
          showClosedToggle
        />
      </section>

      <JobsTableWithDrawer
        jobs={jobs}
        sortCol={sortCol}
        sortDir={sortDir}
        extraParams={extraParams}
        favoriteShopIds={favoriteShopIds}
      />
    </div>
  );
}
