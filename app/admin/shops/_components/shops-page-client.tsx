'use client';

import { useMemo, useState } from 'react';
import { AdminListHeader } from '@/app/admin/_components/admin-list-header';
import { ShopsFilterBar, type FilterDef, type RailCompany, type ShopsFilterValues } from './shops-filter-bar';
import { ShopManagementClient } from './shop-management-client';
import type { ShopRow, SortCol, SortDir } from './shop-table';
import {
  getAreaAncestors, getAreaBySlug, getChildAreaSlug, getRootAreaSlug, resolveShopAreaMatch,
} from '@/lib/constants/areas';
import type { AreaDefWithId } from '@/lib/services/areas';
import type { CreatorOption } from '@/lib/services/users';
import { effectiveStatus } from '@/app/admin/jobs/_components/job-status';

// 元システムの shops-data.tsx（Server Component + Supabase クエリ + searchParams）を
// 静的エクスポート向けにクライアント側へ書き換えたもの。
// ファセット計算・絞り込み・ソートのロジックは元コードの構造を保って useMemo に移植し、
// データはビルド時に page.tsx が lib/mock から組み立てた initialShops を使う。

/** page.tsx（Server Component）がビルド時にモックから組み立てて渡す1店舗分のデータ */
export type ShopSourceRow = {
  id:                 string;
  name:               string;
  prefecture:         string | null;
  city:               string | null;
  address_line1:      string | null;
  address_line2:      string | null;
  tel:                string | null;
  notification_email: string | null;
  line_direct_url:    string | null;
  updated_at:         string;
  created_by:         string;
  station_accesses:   { station: string; lines: string[] }[];
  jobs: {
    id:            string;
    title:         string | null;
    status:        'draft' | 'published' | 'closed';
    deleted_at:    string | null;
    published_at:  string | null;
    valid_through: string | null;
  }[];
};

const STATUS_SORT_PRIORITY: Record<string, number> = {
  scheduled: 1, published: 2, draft: 3, no_jobs: 4, closed: 5,
};

/** 元 DB の computed_status 相当をクライアントで導出する（5値） */
function computeShopStatus(jobs: ShopSourceRow['jobs']): string {
  const active = jobs.filter((j) => !j.deleted_at);
  if (active.length === 0) return 'no_jobs';
  const statuses = active.map((j) =>
    effectiveStatus({ status: j.status, publishedAt: j.published_at, validThrough: j.valid_through }),
  );
  if (statuses.includes('scheduled')) return 'scheduled';
  if (statuses.includes('published')) return 'published';
  if (statuses.includes('draft'))     return 'draft';
  return 'closed';
}

// ファセット計算・ソート用の派生付き行
type DerivedShop = ShopSourceRow & {
  computedStatus: string;
  stationNames:   string[];
  /** 所属エリアの slug チェーン（自身+祖先）。未割り当ては空配列 */
  areaChain:      string[];
  /** バッジ表示用の丸め済み子エリア slug */
  childSlug?:     string;
};

function sortDerivedShops(shops: DerivedShop[], col: SortCol, dir: SortDir): DerivedShop[] {
  const asc = dir === 'asc' ? 1 : -1;
  return [...shops].sort((a, b) => {
    switch (col) {
      case 'status':
        return asc * (
          (STATUS_SORT_PRIORITY[a.computedStatus] ?? 5) -
          (STATUS_SORT_PRIORITY[b.computedStatus] ?? 5)
        );
      case 'name':
        return asc * (a.name ?? '').localeCompare(b.name ?? '', 'ja');
      case 'prefecture':
        return asc * [a.prefecture, a.city].filter(Boolean).join(' ').localeCompare(
          [b.prefecture, b.city].filter(Boolean).join(' '), 'ja',
        );
      case 'updated_at':
        return asc * (a.updated_at < b.updated_at ? -1 : 1);
      default:
        return 0;
    }
  });
}

// ── 沿線カスケードの導出（モック店舗の駅アクセスから会社→路線→駅を組み立てる） ──
// 元システムは路線マスタ（lib/constants/rail）を持つが、デモは店舗データに含まれる
// 路線名から会社を推定して代替する（路線名の接頭辞ベース・十分に決定的）

const RAIL_COMPANY_RULES: [prefix: string, company: string][] = [
  ['JR', 'JR'],
  ['東京メトロ', '東京メトロ'],
  ['都営', '都営交通'],
  ['都電', '都営交通'],
  ['東急', '東急電鉄'],
  ['京王', '京王電鉄'],
  ['小田急', '小田急電鉄'],
  ['西武', '西武鉄道'],
  ['東武', '東武鉄道'],
  ['京急', '京急電鉄'],
  ['京成', '京成電鉄'],
  ['相鉄', '相模鉄道'],
];

function railCompanyOf(line: string): string {
  return RAIL_COMPANY_RULES.find(([prefix]) => line.startsWith(prefix))?.[1] ?? 'その他';
}

type Props = {
  initialShops:    ShopSourceRow[];
  creators:        CreatorOption[];
  areaDefs:        AreaDefWithId[];
  favoriteShopIds: string[];
};

export function ShopsPageClient({ initialShops, creators, areaDefs, favoriteShopIds }: Props) {
  // ドロワー保存のライブ反映用に一覧行を state で持つ（リロードで初期値に戻る=ステートレスデモ）
  const [shops, setShops] = useState(initialShops);

  const [sortCol, setSortCol] = useState<SortCol>('updated_at');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [filter, setFilter] = useState<ShopsFilterValues>({
    status: '', creator: '', area: '', q: '', company: '', line: '', station: '', showClosed: false,
  });

  // 元 shops-data の SortTh リンク仕様: 別カラムクリック=asc・同カラム再クリック=昇降トグル
  function handleSort(col: SortCol) {
    setSortDir(sortCol === col && sortDir === 'asc' ? 'desc' : 'asc');
    setSortCol(col);
  }

  // ① 店舗ごとの派生値（エリアチェーン・駅名・computed_status）
  const derived = useMemo<DerivedShop[]>(() => shops.map((s) => {
    const stationNames = s.station_accesses.map((a) => a.station.trim()).filter(Boolean);
    const match = resolveShopAreaMatch(s.city ?? '', stationNames, s.address_line1 ?? '', areaDefs);
    return {
      ...s,
      stationNames,
      areaChain:      match ? getAreaAncestors(match.slug, areaDefs) : [],
      childSlug:      match ? getChildAreaSlug(match.slug, areaDefs) : undefined,
      computedStatus: computeShopStatus(s.jobs),
    };
  }), [shops, areaDefs]);

  // ② 沿線カスケード（会社→路線→駅）と絞り込み用の逆引き
  const rail = useMemo(() => {
    const linesByCompany    = new Map<string, Set<string>>();
    const stationsByLine    = new Map<string, Set<string>>();
    const stationsByCompany = new Map<string, Set<string>>();
    for (const s of derived) {
      for (const access of s.station_accesses) {
        const station = access.station.trim();
        if (!station) continue;
        for (const line of access.lines) {
          const company = railCompanyOf(line);
          if (!linesByCompany.has(company))    linesByCompany.set(company, new Set());
          if (!stationsByLine.has(line))       stationsByLine.set(line, new Set());
          if (!stationsByCompany.has(company)) stationsByCompany.set(company, new Set());
          linesByCompany.get(company)!.add(line);
          stationsByLine.get(line)!.add(station);
          stationsByCompany.get(company)!.add(station);
        }
      }
    }
    const companies: RailCompany[] = [...linesByCompany.entries()]
      .sort(([a], [b]) => a.localeCompare(b, 'ja'))
      .map(([company, lines]) => ({
        name: company,
        lines: [...lines].sort((a, b) => a.localeCompare(b, 'ja')).map((line) => ({
          name: line,
          stations: [...(stationsByLine.get(line) ?? [])].sort((a, b) => a.localeCompare(b, 'ja')),
        })),
      }));
    return { companies, stationsByLine, stationsByCompany };
  }, [derived]);

  // ③ 絞り込み・ファセット件数・ソート（元 shops-data の構造をそのまま移植）
  const {
    tableRows, statusCounts, creatorCounts, areaCounts, railCounts,
  } = useMemo(() => {
    const filterRail = filter.station || filter.line || filter.company;
    const filterQ    = filter.q.trim().toLowerCase();

    // showClosed 非表示（デフォルト）
    const baseShops = filter.showClosed ? derived : derived.filter((s) => s.computedStatus !== 'closed');

    // 沿線絞り込み: 最も深い選択から対象駅名セットを決める
    let railStations: Set<string> | null = null;
    if (filter.station)      railStations = new Set([filter.station]);
    else if (filter.line)    railStations = rail.stationsByLine.get(filter.line) ?? new Set();
    else if (filter.company) railStations = rail.stationsByCompany.get(filter.company) ?? new Set();

    type FilterKey = 'status' | 'creator' | 'area' | 'q' | 'rail';
    const preds: Record<FilterKey, (s: DerivedShop) => boolean> = {
      status:  (s) => s.computedStatus === filter.status,
      creator: (s) => s.created_by === filter.creator,
      // 'none' = エリア未割り当てのみ
      area:    (s) => filter.area === 'none'
        ? s.areaChain.length === 0
        : s.areaChain.includes(filter.area),
      q:       (s) => (s.name ?? '').toLowerCase().includes(filterQ),
      rail:    (s) => s.stationNames.some((n) => railStations?.has(n) ?? false),
    };
    const activeKeys = (Object.keys(preds) as FilterKey[]).filter((k) => ({
      status: filter.status, creator: filter.creator, area: filter.area, q: filterQ, rail: filterRail,
    })[k]);

    const shopsExcept = (skip: FilterKey | null) =>
      baseShops.filter((s) => activeKeys.every((k) => k === skip || preds[k](s)));

    const allFilteredShops = sortDerivedShops(shopsExcept(null), sortCol, sortDir);

    // ── ファセット件数 ──
    const statusCounts = new Map<string, number>();
    for (const s of shopsExcept('status')) {
      statusCounts.set(s.computedStatus, (statusCounts.get(s.computedStatus) ?? 0) + 1);
    }
    const creatorCounts = new Map<string, number>();
    for (const s of shopsExcept('creator')) {
      creatorCounts.set(s.created_by, (creatorCounts.get(s.created_by) ?? 0) + 1);
    }
    const areaCounts: Record<string, number> = {};
    for (const s of shopsExcept('area')) {
      if (s.areaChain.length === 0) {
        // エリア未割り当ては「なし」バケツに集計（⚠なしチップの件数）
        areaCounts['none'] = (areaCounts['none'] ?? 0) + 1;
        continue;
      }
      for (const slug of s.areaChain) {
        areaCounts[slug] = (areaCounts[slug] ?? 0) + 1;
      }
    }
    const railCounts: Record<string, number> = {};
    for (const s of shopsExcept('rail')) {
      const lines = new Set<string>();
      for (const name of new Set(s.stationNames)) {
        railCounts[`s${name}`] = (railCounts[`s${name}`] ?? 0) + 1;
      }
      for (const access of s.station_accesses) {
        for (const line of access.lines) lines.add(line);
      }
      const companies = new Set<string>();
      for (const line of lines) {
        railCounts[`l${line}`] = (railCounts[`l${line}`] ?? 0) + 1;
        companies.add(railCompanyOf(line));
      }
      for (const c of companies) railCounts[`c${c}`] = (railCounts[`c${c}`] ?? 0) + 1;
    }

    // 表示用 ShopRow へ変換（エリアバッジは丸め済み子エリアの1個のみ）
    const creatorById = new Map(creators.map((c) => [c.id, c.name]));
    const tableRows: ShopRow[] = allFilteredShops.map((s) => {
      const childSlug = s.childSlug;
      return {
        id:                 s.id,
        name:               s.name,
        prefecture:         s.prefecture,
        city:               s.city,
        address_line1:      s.address_line1,
        address_line2:      s.address_line2,
        tel:                s.tel,
        notification_email: s.notification_email,
        line_direct_url:    s.line_direct_url,
        updated_at:         s.updated_at,
        profiles:           creatorById.has(s.created_by) ? { display_name: creatorById.get(s.created_by)! } : null,
        jobs:               s.jobs.map((j) => ({
          id: j.id, title: j.title, status: j.status, deleted_at: j.deleted_at, published_at: j.published_at,
        })),
        areaNames:     childSlug ? [getAreaBySlug(childSlug, areaDefs)?.name ?? ''].filter(Boolean) : [],
        areaSlugs:     childSlug ? [childSlug] : [],
        areaRootSlugs: childSlug ? [getRootAreaSlug(childSlug, areaDefs) ?? null] : [],
      };
    });

    return { tableRows, statusCounts, creatorCounts, areaCounts, railCounts };
  }, [derived, rail, filter, sortCol, sortDir, creators, areaDefs]);

  const filters: FilterDef[] = [
    {
      key: 'status',
      label: 'ステータス',
      options: [
        { value: 'scheduled', label: `予約公開中 (${statusCounts.get('scheduled') ?? 0})` },
        { value: 'published', label: `掲載中 (${statusCounts.get('published') ?? 0})` },
        { value: 'draft',     label: `下書きあり (${statusCounts.get('draft') ?? 0})` },
        { value: 'no_jobs',   label: `求人なし (${statusCounts.get('no_jobs') ?? 0})` },
        { value: 'closed',    label: `終了のみ (${statusCounts.get('closed') ?? 0})` },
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

  return (
    <div className="admin-list-page space-y-4">
      <AdminListHeader title="店舗一覧" />
      <section className="card px-4 py-3">
        <ShopsFilterBar
          values={filter}
          onChange={(patch) => setFilter((prev) => ({ ...prev, ...patch }))}
          filters={filters}
          areaDefs={areaDefs}
          areaCounts={areaCounts}
          railCompanies={rail.companies}
          railCounts={railCounts}
        />
      </section>

      <ShopManagementClient
        shops={tableRows}
        sortCol={sortCol}
        sortDir={sortDir}
        onSort={handleSort}
        favoriteShopIds={favoriteShopIds}
        onShopSaved={(shopId, patch) =>
          setShops((prev) => prev.map((s) => (s.id === shopId ? { ...s, name: patch.name } : s)))
        }
      />
    </div>
  );
}
