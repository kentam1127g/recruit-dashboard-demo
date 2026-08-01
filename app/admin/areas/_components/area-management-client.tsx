'use client';

import { useState, useRef, useEffect } from 'react';

// ─── MatchRow（独自展開状態を持つ外部コンポーネント） ──────────────

function MatchRow({
  label, tag, shops: s, accent, onShopClick, highlighted, small,
}: {
  label: string;
  tag: 'station' | 'city' | 'town';
  shops: ShopRef[];
  accent: 'sky' | 'emerald' | 'amber';
  onShopClick: (shopId: string) => void;
  highlighted?: boolean;
  small?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const colors = {
    sky:     { count: s.length > 0 ? 'text-sky-600' : 'text-ink/25', label: 'bg-sky-50 text-sky-600 border-sky-200' },
    emerald: { count: s.length > 0 ? 'text-emerald-700' : 'text-ink/25', label: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    amber:   { count: s.length > 0 ? 'text-red-700' : 'text-ink/25', label: 'bg-red-50 text-red-700 border-red-300' },
  }[accent];
  const tagLabel = tag === 'station' ? 'ST' : tag === 'town' ? 'TW' : 'CY';

  return (
    <div className="space-y-0.5">
      <div
        className={`flex items-center gap-1.5 rounded px-1 py-0.5 ${s.length > 0 ? 'cursor-pointer hover:bg-ink/[0.03]' : ''}`}
        onClick={s.length > 0 ? () => setIsOpen((v) => !v) : undefined}
      >
        {s.length > 0 ? (
          isOpen
            ? <ChevronDown size={small ? 10 : 12} strokeWidth={2} className="shrink-0 text-ink" />
            : <ChevronRight size={small ? 10 : 12} strokeWidth={2} className="shrink-0 text-ink/40" />
        ) : (
          <span className="inline-block w-2.5" />
        )}
        <span className={`rounded border px-1 py-px text-3xs font-bold ${colors.label}`}>{tagLabel}</span>
        <span className={`text-2xs ${highlighted ? 'font-semibold text-red-600' : 'text-ink/60'}`}>{label}</span>
        <span className={`ml-auto text-xs tabular-nums font-medium ${colors.count}`}>({s.length})</span>
      </div>
      {isOpen && s.length > 0 && (
        <div className="flex flex-wrap gap-x-3 pl-4">
          {s.map((shop) => (
            <button
              key={shop.id}
              type="button"
              onClick={() => onShopClick(shop.id)}
              title={shop.jobCount === 0 ? '公開求人なし' : undefined}
              className={`max-w-[9rem] truncate text-left text-2xs hover:underline ${
                shop.jobCount === 0 ? 'text-ink/25 hover:text-ink/40' : 'text-ink/60 hover:text-ink'
              }`}
            >
              ・{shop.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
// ─── エリア定義の重複チェック ─────────────────────────────────────

type DuplicateEntry = { value: string; slugs: string[] };

function findDuplicates(areas: AreaDef[], pick: (a: AreaDef) => string[]): DuplicateEntry[] {
  const valueToSlugs = new Map<string, string[]>();
  for (const area of areas) {
    for (const value of pick(area)) {
      const list = valueToSlugs.get(value) ?? [];
      list.push(area.slug);
      valueToSlugs.set(value, list);
    }
  }
  return [...valueToSlugs.entries()]
    .filter(([, slugs]) => slugs.length > 1)
    .map(([value, slugs]) => ({ value, slugs }));
}

// ─── 求人数の集計（重複店舗を除外して合算） ───────────────────────

function sumJobCounts(shops: ShopRef[]): number {
  const byId = new Map(shops.map((s) => [s.id, s.jobCount]));
  return [...byId.values()].reduce((sum, n) => sum + n, 0);
}

// ─── GrandchildCard ───────────────────────────────────────────────

function GrandchildCard({ gc, onShopClick, highlighted, highlightedStations, highlightedCities, accentColor }: {
  gc: GrandchildAreaData;
  onShopClick: (shopId: string) => void;
  highlighted?: boolean;
  highlightedStations?: string[];
  highlightedCities?: string[];
  /** 地域色（エリア設定タブと同じ。孫はドットで表す） */
  accentColor?: string;
}) {
  const totalJobs = sumJobCounts([
    ...gc.stationMatchItems.flatMap((i) => i.shops),
    ...gc.townMatchItems.flatMap((i) => i.shops),
    ...gc.cityMatchItems.flatMap((i) => i.shops),
  ]);

  return (
    <div className={`rounded border transition-colors ${highlighted ? 'border-yellow-300 bg-yellow-50' : 'border-ink/8 bg-white'}`}>
      <div className="flex items-center gap-1.5 p-2">
        {accentColor && (
          <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: accentColor }} />
        )}
        <span className="text-2xs font-semibold">{gc.name}</span>
        <span className="text-3xs text-ink/30">/{gc.slug}</span>
        <span className="ml-auto text-xs tabular-nums text-ink/40">({totalJobs})</span>
      </div>
      <div className="space-y-1 px-2 pb-2">
        {gc.stationMatchItems.map((i) => (
          <MatchRow key={i.stationName} label={`${i.stationName}駅`} tag="station" shops={i.shops} accent="sky" onShopClick={onShopClick} highlighted={highlightedStations?.includes(i.stationName)} small />
        ))}
        {gc.townMatchItems.map((i) => (
          <MatchRow key={i.prefix} label={i.prefix} tag="town" shops={i.shops} accent="amber" onShopClick={onShopClick} small />
        ))}
        {gc.cityMatchItems.map((i) => (
          <MatchRow key={i.city} label={i.city} tag="city" shops={i.shops} accent="emerald" onShopClick={onShopClick} highlighted={highlightedCities?.includes(i.city)} small />
        ))}
      </div>
    </div>
  );
}

// ─── LegacyMatchSection ───────────────────────────────────────────

function LegacyMatchSection({ stationMatchItems, cityMatchItems, onShopClick, highlightedStations, highlightedCities }: {
  stationMatchItems: { stationName: string; shops: ShopRef[] }[];
  cityMatchItems:    { city: string; shops: ShopRef[] }[];
  onShopClick: (shopId: string) => void;
  highlightedStations?: string[];
  highlightedCities?: string[];
}) {
  return (
    <div className="space-y-1">
      {stationMatchItems.map((i) => (
        <MatchRow key={i.stationName} label={`${i.stationName}駅`} tag="station" shops={i.shops} accent="sky" onShopClick={onShopClick} highlighted={highlightedStations?.includes(i.stationName)} />
      ))}
      {cityMatchItems.map((i) => (
        <MatchRow key={i.city} label={i.city} tag="city" shops={i.shops} accent="emerald" onShopClick={onShopClick} highlighted={highlightedCities?.includes(i.city)} />
      ))}
    </div>
  );
}

import { ChevronsDown, ChevronsUp, ChevronDown, ChevronRight, LandPlot, MapPin } from 'lucide-react';
import { AREA_ROOT_COLOR, AREA_FALLBACK_COLOR } from '@/components/ui/area-badge';
import { Drawer, flashIfDrawerFormDirty } from '@/components/ui/drawer';
import { ShopDrawerContent, ShopDrawerDetailButton, ShopDrawerTitle, type DrawerShop } from '@/app/admin/shops/_components/shop-drawer-content';
import type { AdminOption } from '@/app/admin/types';
import { fetchShopWithAdminsForDrawer } from '@/app/admin/applications/actions';
import { getAreaBySlug, resolveShopAreaMatch, type AreaDef } from '@/lib/constants/areas';
import type { AreaRow } from '@/lib/services/areas';
import { searchStations } from '@/lib/mock/stations';
import { AreaSettings } from './area-settings';

export type ShopRef = { id: string; name: string; jobCount: number };

export type GrandchildAreaData = {
  slug: string;
  name: string;
  stationMatchItems: { stationName: string; shops: ShopRef[] }[];
  townMatchItems:    { prefix: string; shops: ShopRef[] }[];
  cityMatchItems:    { city: string; shops: ShopRef[] }[];
};

export type ChildAreaData = {
  slug: string;
  name: string;
  isMultiParent: boolean;
  grandchildren: GrandchildAreaData[];
  // 孫がない子エリア（西東京・神奈川等）用
  stationMatchItems: { stationName: string; shops: ShopRef[] }[];
  cityMatchItems:    { city: string; shops: ShopRef[] }[];
};

export type ParentAreaData = {
  slug: string;
  name: string;
  children: ChildAreaData[];
};

export type AreaMatchType = 'ST' | 'TW' | 'CY' | null;
export type UnmappedCityData    = { city: string; shops: (ShopRef & { areaName: string; areaMatchType: AreaMatchType })[] };
export type UnmappedStationData = {
  stationName: string;
  shops: (ShopRef & { areaName: string; areaMatchType: AreaMatchType })[];
  suggestedSlug?: string;
};

type Props = {
  parentAreas:      ParentAreaData[];
  unmappedCities:   UnmappedCityData[];
  unmappedStations: UnmappedStationData[];
  areaRows:         AreaDef[];
  allAreas:         AreaRow[];
  /** エリア別の公開求人数（祖先合算済み・エリア設定タブの求人数カラム用） */
  jobCountByAreaId: Record<number, number>;
};

// ─── エリア判定テスト ──────────────────────────────────────────────

type MatchResult = {
  childSlugs:       string[];
  leafSlugs:        string[];
  matchedStations:  string[];
  matchedCities:    string[];
};

function AreaMatcher({ onMatch, areaRows }: { onMatch: (result: MatchResult) => void; areaRows: AreaDef[] }) {
  const [city,         setCity]         = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [stationsRaw,  setStationsRaw]  = useState('');
  // 駅名 → 路線一覧（駅データに存在しない駅名は null = 未登録）
  const [stationLines, setStationLines] = useState<Map<string, string[] | null>>(new Map());

  const hasInput = city.trim() || addressLine1.trim() || stationsRaw.trim();
  const stations = stationsRaw.split(/[\s,、]+/).map((s) => s.trim()).filter(Boolean);
  const match = hasInput ? resolveShopAreaMatch(city.trim(), stations, addressLine1.trim(), areaRows) : null;
  const leafSlugs = match ? [match.slug] : [];

  const leafAreas = leafSlugs.map((s) => getAreaBySlug(s, areaRows)).filter(Boolean);

  // 入力された駅名を駅データ（モック）で照合する（元は data/stations.json のローカル参照）
  useEffect(() => {
    const names = stationsRaw.split(/[\s,、]+/).map((s) => s.trim()).filter(Boolean);
    if (names.length === 0) {
      setStationLines(new Map());
      return;
    }
    let ignore = false;
    void Promise.all(
      names.map(async (name) => {
        const results = await searchStations(name);
        const hit = results.find((r) => r.station === name);
        return [name, hit ? hit.lines : null] as const;
      }),
    ).then((entries) => {
      if (!ignore) setStationLines(new Map(entries));
    });
    return () => { ignore = true; };
  }, [stationsRaw]);

  useEffect(() => {
    // slug が葉ノード（孫エリア）なら parentSlugs が子エリアカード
    // slug が中間ノード（新宿の特例）なら parentSlugs がルート → slug 自身が子エリアカード
    const childSlugs = leafSlugs.flatMap((slug) => {
      const area = getAreaBySlug(slug, areaRows);
      if (!area) return [];
      return area.parentSlugs.flatMap((parentSlug) => {
        const parent = getAreaBySlug(parentSlug, areaRows);
        if (!parent) return [];
        return parent.parentSlugs.length === 0 ? [slug] : [parentSlug];
      });
    });
    // 1店舗=1行表示に合わせ、勝った条件の値のみハイライトする
    const matchedStations = match?.matchType === 'ST' ? [match.matchedValue] : [];
    const matchedCities   = match?.matchType === 'CY' ? [match.matchedValue] : [];
    onMatch({ childSlugs, leafSlugs, matchedStations, matchedCities });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city, addressLine1, stationsRaw]);

  function clearAll() {
    setCity('');
    setAddressLine1('');
    setStationsRaw('');
  }

  return (
    <div className="space-y-2">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xs font-semibold">エリア判定テスト</h2>
          <p className="mt-0.5 text-3xs text-ink/40">保存なし。入力値からエリア振り分けを確認。</p>
        </div>
        {hasInput && (
          <button type="button" onClick={clearAll} className="btn-ghost text-3xs">
            クリア
          </button>
        )}
      </div>
      <div className="space-y-1.5">
        <div>
          <label className="form-label">市区町村</label>
          <input
            className="form-input w-full"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="例：豊島区"
          />
        </div>
        <div>
          <label className="form-label">住所 line1</label>
          <input
            className="form-input w-full"
            value={addressLine1}
            onChange={(e) => setAddressLine1(e.target.value)}
            placeholder="例：歌舞伎町1丁目"
          />
        </div>
        <div>
          <label className="form-label">最寄り駅（スペース区切り・「駅」なし）</label>
          <input
            className="form-input w-full"
            value={stationsRaw}
            onChange={(e) => setStationsRaw(e.target.value)}
            placeholder="例：池袋 上野"
          />
          {stations.length > 0 && (
            <div className="mt-1.5 space-y-0.5">
              {stations.map((station) => {
                const lines = stationLines.get(station);
                return (
                  <div key={station} className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                    <span className="text-2xs text-ink/60">{station}駅</span>
                    {lines === null && (
                      <span className="text-2xs text-red-500">未登録</span>
                    )}
                    {lines != null && lines.length > 0 && (
                      <span className="text-3xs text-ink/35">{lines.join(' / ')}</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
      {hasInput && (
        <div className="rounded border border-ink/10 bg-ink/[0.02] p-2 space-y-1">
          {leafAreas.length === 0 ? (
            <p className="text-2xs text-red-400">未割り当て（どのエリアにも一致しない）</p>
          ) : (
            leafAreas.map((area) => area && match && (() => {
              const mt = match.matchType;
              const badge = mt === 'ST'
                ? 'bg-sky-50 text-sky-600 border-sky-200'
                : mt === 'TW'
                  ? 'bg-red-50 text-red-700 border-red-300'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200';
              // area.slug を起点に親チェーンを組む（ルート除外）
              const breadcrumb = [...area.parentSlugs]
                .map((s) => getAreaBySlug(s, areaRows))
                .filter((a): a is NonNullable<typeof a> => !!a);
              return (
                <div key={area.slug} className="flex flex-wrap items-center gap-1">
                  <span className={`rounded border px-1 py-px text-3xs font-bold ${badge}`}>{mt}</span>
                  <span className="text-2xs font-medium text-ink">{area.name}</span>
                  {breadcrumb.length > 0 && (
                    <span className="text-3xs text-ink/35">
                      {breadcrumb.map((a) => `/${a.slug}`).join('')}/{area.slug}
                    </span>
                  )}
                </div>
              );
            })()
            )
          )}
        </div>
      )}
    </div>
  );
}

export function AreaManagementClient({
  parentAreas,
  unmappedCities,
  unmappedStations,
  areaRows,
  allAreas,
  jobCountByAreaId,
}: Props) {
  const [activeTab,              setActiveTab]              = useState<'map' | 'settings'>('map');
  const [activeShopId,           setActiveShopId]           = useState<string | null>(null);

  // ドロワーを開く前に未保存ガードを通す（素の button トリガーは drawer.tsx の a[href] capture ガードに
  // 引っかからないため、ここで明示的にブロックする）
  function openShopDrawer(shopId: string) {
    if (shopId === activeShopId) return; // 既に開いている対象: リフェッチも警告も不要
    if (flashIfDrawerFormDirty()) return;
    setActiveShopId(shopId);
  }
  const [drawerShop,             setDrawerShop]             = useState<DrawerShop | null>(null);
  const [drawerAdmins,           setDrawerAdmins]           = useState<AdminOption[]>([]);
  const [isDrawerLoading,        setIsDrawerLoading]        = useState(false);
  const [expandedChildren,       setExpandedChildren]       = useState<Set<string>>(new Set());
  const DUPLICATE_STATIONS = findDuplicates(areaRows, (a) => a.stationMatch ?? []);
  const DUPLICATE_CITIES   = findDuplicates(areaRows, (a) => a.cityMatch);
  const DUPLICATE_TOWNS    = findDuplicates(areaRows, (a) => a.townMatch ?? []);
  const [expandedStations,       setExpandedStations]       = useState<Set<string>>(new Set());
  const [expandedCities,         setExpandedCities]         = useState<Set<string>>(new Set());
  const [highlightedChildSlugs,  setHighlightedChildSlugs]  = useState<string[]>([]);
  const [highlightedLeafSlugs,   setHighlightedLeafSlugs]   = useState<string[]>([]);
  const [highlightedStations,    setHighlightedStations]    = useState<string[]>([]);
  const [highlightedCities,      setHighlightedCities]      = useState<string[]>([]);
  const childCardRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  useEffect(() => {
    if (highlightedChildSlugs.length === 0) return;
    const el = childCardRefs.current.get(highlightedChildSlugs[0]);
    el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [highlightedChildSlugs]);

  // ドロワーは開くたびにモック action で取得（一覧 props に全店舗データを載せない）
  useEffect(() => {
    if (!activeShopId) {
      // 閉じるアニメーション中も表示を保持するため、ここでは破棄しない（次回開時にリセット）
      setIsDrawerLoading(false);
      return;
    }
    let ignore = false;
    setDrawerShop(null);
    setDrawerAdmins([]);
    setIsDrawerLoading(true);
    void fetchShopWithAdminsForDrawer(activeShopId)
      .then(({ shop, admins }) => {
        if (!ignore) {
          setDrawerShop(shop);
          setDrawerAdmins(admins);
          setIsDrawerLoading(false);
        }
      })
      .catch(() => {
        if (!ignore) setIsDrawerLoading(false);
      });
    return () => { ignore = true; };
  }, [activeShopId]);

  function toggleChild(slug: string) {
    setExpandedChildren((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug); else next.add(slug);
      return next;
    });
  }

  function toggleStation(name: string) {
    setExpandedStations((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name); else next.add(name);
      return next;
    });
  }

  function toggleCity(city: string) {
    setExpandedCities((prev) => {
      const next = new Set(prev);
      if (next.has(city)) next.delete(city); else next.add(city);
      return next;
    });
  }

  function childAllShops(child: ChildAreaData): ShopRef[] {
    // 孫エリアの店舗 + 子エリア直付け（新宿の特例のフォールバック分）の両方を合算する
    return [
      ...child.grandchildren.flatMap((gc) => [
        ...gc.stationMatchItems.flatMap((i) => i.shops),
        ...gc.townMatchItems.flatMap((i) => i.shops),
        ...gc.cityMatchItems.flatMap((i) => i.shops),
      ]),
      ...child.stationMatchItems.flatMap((i) => i.shops),
      ...child.cityMatchItems.flatMap((i) => i.shops),
    ];
  }

  return (
    <>
      {/* タブ */}
      <div className="mb-4 flex gap-1 border-b border-ink/10">
        <button
          type="button"
          onClick={() => setActiveTab('map')}
          className={`px-4 py-2 text-xs font-medium ${activeTab === 'map' ? 'border-b-2 border-ink text-ink' : 'text-ink/40 hover:text-ink/60'}`}
        >
          マッピング確認
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          className={`px-4 py-2 text-xs font-medium ${activeTab === 'settings' ? 'border-b-2 border-ink text-ink' : 'text-ink/40 hover:text-ink/60'}`}
        >
          エリア設定
        </button>
      </div>

      {activeTab === 'settings' && (
        <div className="max-w-[1200px]">
          <AreaSettings allAreas={allAreas} jobCountById={jobCountByAreaId} />
        </div>
      )}

      {activeTab === 'map' && <>
      {/* 凡例（2カラムの外・上部） */}
      <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-2xs text-ink/50">
        <span className="font-medium">凡例：</span>
        <span className="rounded border border-sky-200 bg-sky-50 px-1 text-sky-600 font-bold">ST</span>
        <span>stationMatch（駅名一致）</span>
        <span className="rounded border border-red-300 bg-red-50 px-1 text-red-700 font-bold">TW</span>
        <span>townMatch（住所先頭一致・歌舞伎町のみ特例）</span>
        <span className="rounded border border-emerald-200 bg-emerald-50 px-1 text-emerald-700 font-bold">CY</span>
        <span>cityMatch（市区町村一致・フォールバック）</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-10 gap-5">

        {/* ── 左カラム：エリア階層 ── */}
        <div className="col-span-7 self-start space-y-4">
          {/* エリア階層（親→子→孫） */}
          {parentAreas.map((parent) => {
            const areaColors = AREA_ROOT_COLOR[parent.slug] ?? AREA_FALLBACK_COLOR;
            return (
            <section key={parent.slug} className="space-y-3 rounded-md border border-ink/10 bg-white p-4">
              <div className="flex items-center gap-2">
                <LandPlot size={15} strokeWidth={2.5} className="shrink-0" style={{ color: areaColors.text }} />
                <h2 className="font-semibold">{parent.name}</h2>
                <span className="text-xs text-ink/40">/{parent.slug}</span>
                {parent.children.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const allSlugs = parent.children.map((c) => c.slug);
                      const allExpanded = allSlugs.every((s) => expandedChildren.has(s));
                      setExpandedChildren((prev) => {
                        const next = new Set(prev);
                        if (allExpanded) {
                          allSlugs.forEach((s) => next.delete(s));
                        } else {
                          allSlugs.forEach((s) => next.add(s));
                        }
                        return next;
                      });
                    }}
                    className="ml-auto flex items-center gap-0.5 text-3xs text-ink/40 hover:text-ink"
                  >
                    {parent.children.every((c) => expandedChildren.has(c.slug))
                      ? <><ChevronsUp size={10} />全折りたたみ</>
                      : <><ChevronsDown size={10} />全展開</>}
                  </button>
                )}
              </div>

              {parent.children.length > 0 && (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] items-start gap-3">
                  {parent.children.map((child) => {
                    const jobCount = sumJobCounts(childAllShops(child));
                    const childIsExpanded = expandedChildren.has(child.slug);
                    return (
                      <div
                        key={child.slug}
                        ref={(el) => { if (el) childCardRefs.current.set(child.slug, el); else childCardRefs.current.delete(child.slug); }}
                        className={`rounded-md border transition-colors ${highlightedChildSlugs.includes(child.slug) ? 'border-yellow-300 bg-yellow-50' : 'border-ink/10 bg-white'}`}
                      >
                        {/* 子エリアヘッダー（クリックで折りたたみ） */}
                        <div
                          className="flex cursor-pointer flex-wrap items-center gap-1.5 p-4"
                          onClick={() => toggleChild(child.slug)}
                        >
                          {childIsExpanded
                            ? <ChevronDown size={12} strokeWidth={2} className="shrink-0 text-ink" />
                            : <ChevronRight size={12} strokeWidth={2} className="shrink-0 text-ink/40" />}
                          <MapPin size={11} strokeWidth={2.5} className="shrink-0" style={{ color: areaColors.text }} />
                          <span className="text-xs font-semibold">{child.name}</span>
                          {child.isMultiParent && (
                            <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-3xs text-amber-700">
                              複数親
                            </span>
                          )}
                          <span className="text-3xs text-ink/30">/{child.slug}</span>
                          <span className={`ml-auto text-xs tabular-nums ${jobCount > 0 ? 'font-medium text-ink/70' : 'text-ink/25'}`}>({jobCount})</span>
                        </div>

                        {childIsExpanded && (
                          <div className="space-y-2 px-4 pb-4 pt-3">
                            {/* 孫エリアあり（東京23区の子エリア） */}
                            {child.grandchildren.length > 0 && (
                              <div className="space-y-1.5">
                                {child.grandchildren.map((gc) => (
                                  <GrandchildCard
                                    key={gc.slug}
                                    gc={gc}
                                    onShopClick={openShopDrawer}
                                    highlighted={highlightedLeafSlugs.includes(gc.slug)}
                                    highlightedStations={highlightedStations}
                                    highlightedCities={highlightedCities}
                                    accentColor={areaColors.text}
                                  />
                                ))}
                                {child.stationMatchItems.map((i) => (
                                  <MatchRow
                                    key={i.stationName}
                                    label={`${i.stationName}駅`}
                                    tag="station"
                                    shops={i.shops}
                                    accent="sky"
                                    onShopClick={openShopDrawer}
                                    highlighted={highlightedStations.includes(i.stationName)}
                                  />
                                ))}
                                {child.cityMatchItems.map((i) => (
                                  <MatchRow
                                    key={i.city}
                                    label={i.city}
                                    tag="city"
                                    shops={i.shops}
                                    accent="emerald"
                                    onShopClick={openShopDrawer}
                                    highlighted={highlightedCities.includes(i.city)}
                                  />
                                ))}
                              </div>
                            )}

                            {/* 孫エリアなし（西東京・神奈川等の子エリア）→ 従来表示 */}
                            {child.grandchildren.length === 0 && (
                              <LegacyMatchSection
                                stationMatchItems={child.stationMatchItems}
                                cityMatchItems={child.cityMatchItems}
                                onShopClick={openShopDrawer}
                                highlightedStations={highlightedStations}
                                highlightedCities={highlightedCities}
                              />
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
            );
          })}

        </div>

        {/* ── 右カラム：未割り当て（市区町村 + 駅名） ── */}
        <div className="col-span-3">
        <div className="sticky top-10 space-y-4">

        <div className="rounded-md border border-ink/10 bg-white p-3">
          <AreaMatcher
            areaRows={areaRows}
            onMatch={({ childSlugs, leafSlugs, matchedStations, matchedCities }) => {
              setHighlightedChildSlugs(childSlugs);
              setHighlightedLeafSlugs(leafSlugs);
              setHighlightedStations(matchedStations);
              setHighlightedCities(matchedCities);
            }}
          />
        </div>

        <div className="max-h-[calc(55vh)] overflow-y-auto rounded-md border border-ink/10 bg-white p-3 space-y-4">

          {/* 未割り当て市区町村（0件でも見出し表示） */}
          <div className="space-y-2">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="rounded border border-emerald-200 bg-emerald-50 px-1 py-px text-3xs font-bold text-emerald-700">CY</span>
                <h2 className="text-xs font-semibold text-ink">未割り当て市区町村</h2>
              </div>
              <p className="mt-0.5 text-3xs text-ink/40">
                cityMatch 未登録。エリア設定タブでの追加を検討。
              </p>
            </div>
            {unmappedCities.length === 0 && (
              <p className="text-3xs text-ink/30">なし</p>
            )}
            {unmappedCities.map(({ city, shops: s }) => {
              const isOpen = expandedCities.has(city);
              return (
                <div key={city} className="rounded border border-ink/10 bg-white">
                  <button
                    type="button"
                    onClick={() => toggleCity(city)}
                    className="flex w-full items-center gap-1.5 px-3 py-2 text-left"
                  >
                    {isOpen
                      ? <ChevronDown size={12} strokeWidth={2} className="shrink-0 text-ink" />
                      : <ChevronRight size={12} strokeWidth={2} className="shrink-0 text-ink/40" />}
                    <span className="text-2xs font-medium text-ink/70">{city}</span>
                    <span className="ml-auto text-xs tabular-nums text-ink/50">({s.length})</span>
                  </button>
                  {isOpen && (
                    <div className="space-y-0.5 border-t border-ink/10 px-3 py-2">
                      {s.map((shop) => (
                        <div key={shop.id} className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openShopDrawer(shop.id)}
                            className="truncate text-2xs text-ink/60 hover:text-ink hover:underline"
                          >
                            {shop.name}
                          </button>
                          {shop.areaName && (
                            <div className="ml-auto flex shrink-0 items-center gap-1">
                              {shop.areaMatchType && (
                                <span className={`rounded border px-1 py-px text-3xs font-bold ${
                                  shop.areaMatchType === 'ST' ? 'bg-sky-50 text-sky-600 border-sky-200'
                                  : shop.areaMatchType === 'TW' ? 'bg-red-50 text-red-700 border-red-300'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                }`}>{shop.areaMatchType}</span>
                              )}
                              <span className="text-2xs text-ink/60">{shop.areaName}</span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* 未割り当て駅名 */}
          <div className="space-y-2 border-t border-ink/8 pt-4">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="rounded border border-sky-200 bg-sky-50 px-1 py-px text-3xs font-bold text-sky-600">ST</span>
                <h2 className="text-xs font-semibold text-ink">未割り当て駅名</h2>
              </div>
              <p className="mt-0.5 text-3xs text-ink/40">
                stationMatch 未登録。エリア設定タブでの追加を検討。
              </p>
            </div>
            {unmappedStations.length === 0 && (
              <p className="text-3xs text-ink/30">なし</p>
            )}
            {unmappedStations.map(({ stationName, shops: s, suggestedSlug }) => {
              const isOpen = expandedStations.has(stationName);
              return (
                <div key={stationName} className="rounded border border-ink/10 bg-white">
                  <button
                    type="button"
                    onClick={() => toggleStation(stationName)}
                    className="flex w-full items-center gap-1.5 px-3 py-2 text-left"
                  >
                    {isOpen
                      ? <ChevronDown size={12} strokeWidth={2} className="shrink-0 text-ink" />
                      : <ChevronRight size={12} strokeWidth={2} className="shrink-0 text-ink/40" />}
                    <span className="text-2xs font-medium text-ink/70">{stationName}駅</span>
                    <span className="ml-auto text-xs tabular-nums text-ink/50">({s.length})</span>
                  </button>
                  {isOpen && (
                    <div className="space-y-0.5 border-t border-ink/10 px-3 py-2">
                      {s.map((shop) => (
                        <div key={shop.id} className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openShopDrawer(shop.id)}
                            className="truncate text-2xs text-ink/60 hover:text-ink hover:underline"
                          >
                            {shop.name}
                          </button>
                          {shop.areaName && (
                            <div className="ml-auto flex shrink-0 items-center gap-1">
                              {shop.areaMatchType && (
                                <span className={`rounded border px-1 py-px text-3xs font-bold ${
                                  shop.areaMatchType === 'ST' ? 'bg-sky-50 text-sky-600 border-sky-200'
                                  : shop.areaMatchType === 'TW' ? 'bg-red-50 text-red-700 border-red-300'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                }`}>{shop.areaMatchType}</span>
                              )}
                              <span className="text-2xs text-ink/60">{shop.areaName}</span>
                            </div>
                          )}
                        </div>
                      ))}
                      {suggestedSlug && (
                        <p className="mt-1.5 border-t border-ink/8 pt-1.5 text-3xs text-ink/40">
                          追加先の候補: <span className="font-medium text-ink/60">{suggestedSlug}</span>（エリア設定タブの stationMatch に追加）
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

        </div>{/* /未割り当てカード */}

        {/* エリア定義の重複チェック（独立カード） */}
        <div className="rounded-md border border-ink/10 bg-white p-3 space-y-2">
          <h2 className="text-xs font-semibold text-ink">エリア判定重複チェック</h2>
          {DUPLICATE_STATIONS.length === 0 && DUPLICATE_CITIES.length === 0 && DUPLICATE_TOWNS.length === 0 ? (
            <p className="text-3xs text-ink/30">なし</p>
          ) : (
            <div className="space-y-0.5">
              {DUPLICATE_STATIONS.map(({ value, slugs }) => (
                <div key={`st-${value}`} className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded border border-sky-200 bg-sky-50 px-1 py-px text-3xs font-bold text-sky-600">ST</span>
                  <span className="text-2xs font-medium text-red-600">{value}</span>
                  <span className="text-3xs text-ink/40">{slugs.join(' / ')}</span>
                </div>
              ))}
              {DUPLICATE_CITIES.map(({ value, slugs }) => (
                <div key={`cy-${value}`} className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded border border-emerald-200 bg-emerald-50 px-1 py-px text-3xs font-bold text-emerald-700">CY</span>
                  <span className="text-2xs font-medium text-red-600">{value}</span>
                  <span className="text-3xs text-ink/40">{slugs.join(' / ')}</span>
                </div>
              ))}
              {DUPLICATE_TOWNS.map(({ value, slugs }) => (
                <div key={`tw-${value}`} className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded border border-red-300 bg-red-50 px-1 py-px text-3xs font-bold text-red-700">TW</span>
                  <span className="text-2xs font-medium text-red-600">{value}</span>
                  <span className="text-3xs text-ink/40">{slugs.join(' / ')}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        </div>{/* /sticky wrapper */}
        </div>{/* /col wrapper */}

      </div>

      {/* 店舗ドロワー */}
      {(() => {
        // effect（ペイント後）で null 化する前の1フレームに前回店舗が見えないよう stale 判定を挟む
        const isStale = activeShopId !== null && drawerShop !== null && drawerShop.id !== activeShopId;
        const showLoading = isDrawerLoading || isStale;
        return (
          <Drawer
            activeId={activeShopId}
            onClose={() => setActiveShopId(null)}
            title={showLoading ? '読み込み中…' : drawerShop ? <ShopDrawerTitle shop={drawerShop} /> : '店舗詳細'}
            headerAction={drawerShop ? <ShopDrawerDetailButton shop={drawerShop} /> : undefined}
          >
            {showLoading ? (
              <div className="p-6 text-sm text-ink/40">読み込み中…</div>
            ) : drawerShop ? (
              <ShopDrawerContent key={activeShopId} shop={drawerShop} admins={drawerAdmins} onShopSaved={(patch) => setDrawerShop((prev) => prev ? { ...prev, ...patch } : prev)} />
            ) : (
              <div className="p-6 text-sm text-ink/40">情報が見つかりません</div>
            )}
          </Drawer>
        );
      })()}
      </>}
    </>
  );
}
