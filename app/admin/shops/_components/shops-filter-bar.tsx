'use client';

import type { ReactNode } from 'react';
import { useState, useEffect } from 'react';
import { MapPin, ListFilter, AlertTriangle } from 'lucide-react';
import { getParentAreas, getChildAreas, getAreaAncestors, getAreaBySlug, type AreaDef } from '@/lib/constants/areas';
import { AREA_ROOT_COLOR, AREA_FALLBACK_COLOR } from '@/components/ui/area-badge';

// 元システムの共通 AdminFilterBar（URL searchParams 駆動）の店舗一覧向けサブセット。
// 静的エクスポートのデモでは searchParams をサーバーで扱えないため、
// 絞り込み状態は親のクライアント state（values / onChange）で持つ。

/** count を渡すと 0 件の選択肢は非表示になる（選択中は残る）。固定語彙（ステータス等）は count を渡さず常時表示する */
export type FilterOption = { value: string; label: string; count?: number };

/** 絞り込み1項目分の定義（セレクト表示） */
export type FilterDef = {
  key:     'status' | 'creator';
  label:   string;
  options: FilterOption[];
};

/** 沿線カスケード（会社→路線→駅）。デモはモック店舗の駅アクセスから導出した名前キーで扱う */
export type RailCompany = { name: string; lines: { name: string; stations: string[] }[] };

export type ShopsFilterValues = {
  status:     string;
  creator:    string;
  /** 最も深い選択エリア slug（'none' = エリア未割り当てのみ） */
  area:       string;
  /** フリーワード（店舗名・確定値） */
  q:          string;
  company:    string;
  line:       string;
  station:    string;
  showClosed: boolean;
};

type Props = {
  values:        ShopsFilterValues;
  onChange:      (patch: Partial<ShopsFilterValues>) => void;
  filters:       FilterDef[];
  areaDefs:      AreaDef[];
  /** エリア slug → 件数（各タグに (n) を表示・0件タグは非表示） */
  areaCounts:    Record<string, number>;
  railCompanies: RailCompany[];
  /** 沿線の件数。キーは `c{会社名}` / `l{路線名}` / `s{駅名}` */
  railCounts:    Record<string, number>;
};

/** セレクト2種（status/creator）の patch を型安全に作る（computed key の型劣化を避ける） */
function selectPatch(key: FilterDef['key'], value: string): Partial<ShopsFilterValues> {
  return key === 'status' ? { status: value } : { creator: value };
}

export function ShopsFilterBar({ values, onChange, filters, areaDefs, areaCounts, railCompanies, railCounts }: Props) {
  const [inputQ, setInputQ] = useState(values.q);
  useEffect(() => { setInputQ(values.q); }, [values.q]);

  function clearAll() {
    setInputQ('');
    onChange({ status: '', creator: '', area: '', q: '', company: '', line: '', station: '' });
  }

  const hasRailValue = !!(values.company || values.line || values.station);
  const hasActiveFilter =
    filters.some((f) => values[f.key]) || !!values.area || !!values.q || hasRailValue;

  // エリアカスケード: 選択 slug から祖先をたどり [親, 子, 孫] の選択状態を復元する
  const areaSlug   = values.area;
  const areaChain  = areaSlug && areaSlug !== 'none' ? getAreaAncestors(areaSlug, areaDefs).reverse() : [];
  const selParent  = areaChain[0] ?? '';
  const selChild   = areaChain[1] ?? '';
  const selGrand   = areaChain[2] ?? '';
  const childAreas = selParent ? getChildAreas(selParent, areaDefs) : [];
  const grandAreas = selChild  ? getChildAreas(selChild, areaDefs)  : [];

  const areaLabel = (slug: string, name: string) => `${name} (${areaCounts[slug] ?? 0})`;

  const visibleArea = (slug: string, selected: string) =>
    (areaCounts[slug] ?? 0) > 0 || slug === selected;

  const sortByCount = <T extends { slug: string }>(areas: T[]): T[] =>
    [...areas].sort((a, b) => (areaCounts[b.slug] ?? 0) - (areaCounts[a.slug] ?? 0));

  const visibleOptions = (def: FilterDef) =>
    def.options.filter((o) => o.count === undefined || o.count > 0 || values[def.key] === o.value);

  // 沿線カスケード
  const selCompany   = values.company ? railCompanies.find((c) => c.name === values.company) : undefined;
  const railLines    = selCompany?.lines ?? [];
  const railStations = values.line
    ? railLines.find((l) => l.name === values.line)?.stations ?? []
    : [];

  const railLabel = (key: string, name: string) => `${name} (${railCounts[key] ?? 0})`;

  const visibleRail = (key: string, value: string, selected: string) =>
    (railCounts[key] ?? 0) > 0 || value === selected;

  // アクティブフィルターチップ
  type Chip = { id: string; label: ReactNode; onRemove: () => void; area?: { bg: string; text: string }; areaIsGrand?: boolean; areaIsNone?: boolean };
  const activeChips: Chip[] = [];

  if (areaSlug === 'none') {
    // エリア未割り当て絞り込み（AreaNoneBadge と同じ赤地白抜き）
    activeChips.push({
      id: 'area',
      label: 'なし',
      onRemove: () => onChange({ area: '' }),
      area: { bg: '#ef4444', text: '#ffffff' },
      areaIsNone: true,
    });
  } else if (areaSlug) {
    const deepestSlug = selGrand || selChild || selParent;
    const deepestName = getAreaBySlug(deepestSlug, areaDefs)?.name ?? deepestSlug;
    activeChips.push({
      id: 'area',
      label: deepestName,
      onRemove: () => onChange({ area: '' }),
      area: AREA_ROOT_COLOR[selParent] ?? AREA_FALLBACK_COLOR,
      areaIsGrand: !!selGrand,
    });
  }
  for (const def of filters) {
    const val = values[def.key];
    if (!val) continue;
    const optLabel = def.options.find((o) => o.value === val)?.label ?? val;
    activeChips.push({
      id: def.key,
      label: <><span className="text-ink/45">{def.label}:</span> {optLabel}</>,
      onRemove: () => onChange(selectPatch(def.key, '')),
    });
  }
  if (values.q) {
    activeChips.push({
      id: 'search',
      label: <><span className="text-ink/45">検索:</span> {values.q}</>,
      onRemove: () => { setInputQ(''); onChange({ q: '' }); },
    });
  }
  if (hasRailValue) {
    if (values.station) {
      activeChips.push({
        id: 'rail',
        label: <><span className="text-ink/45">駅:</span> {values.station}</>,
        onRemove: () => onChange({ company: '', line: '', station: '' }),
      });
    } else if (values.line) {
      activeChips.push({
        id: 'rail',
        label: <><span className="text-ink/45">路線:</span> {values.line}</>,
        onRemove: () => onChange({ company: values.company, line: '', station: '' }),
      });
    } else if (values.company) {
      activeChips.push({
        id: 'rail',
        label: <><span className="text-ink/45">鉄道会社:</span> {values.company}</>,
        onRemove: () => onChange({ company: '', line: '', station: '' }),
      });
    }
  }

  // 「終了を表示」トグル。絞り込みなし=エリアタグ行の右端 / 絞り込みあり=最下段右端（行数を増やさない）
  const closedToggleNode = (
    <label className="ml-auto flex shrink-0 cursor-pointer items-center gap-1.5 text-xs text-ink/50 select-none">
      <input
        type="checkbox"
        checked={values.showClosed}
        onChange={(e) => onChange({ showClosed: e.target.checked })}
        className="rounded"
      />
      終了を表示
    </label>
  );
  const closedToggleInAreaRow = !hasActiveFilter;

  return (
    <div className="w-full space-y-2">

      {/* セレクター行 */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {/* 絞り込みアイコン + プレーンテキスト + 全アクティブフィルター数（赤丸白抜き） */}
          <span className="flex shrink-0 items-center gap-1">
            <ListFilter size={14} strokeWidth={1.75} className="shrink-0 text-ink/40" />
            <span className="text-xs text-ink/70">絞り込み</span>
            {activeChips.length > 0 && (
              <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-xs font-bold leading-none text-white">
                {activeChips.length}
              </span>
            )}
          </span>
          {filters.map((def) => (
            <select
              key={def.key}
              value={values[def.key]}
              onChange={(e) => onChange(selectPatch(def.key, e.target.value))}
              className="form-input py-1 text-xs"
            >
              <option value="">{def.label}: すべて</option>
              {visibleOptions(def).map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          ))}

          {/* 沿線セレクター（会社→路線→駅のカスケード・インライン表示） */}
          <div className="flex flex-wrap items-center gap-1.5">
            <select
              value={values.company}
              onChange={(e) => onChange({ company: e.target.value, line: '', station: '' })}
              className="form-input py-1 text-xs"
            >
              <option value="">鉄道会社: すべて</option>
              {railCompanies.filter((c) => visibleRail(`c${c.name}`, c.name, values.company)).map((c) => (
                <option key={c.name} value={c.name}>
                  {railLabel(`c${c.name}`, c.name)}
                </option>
              ))}
            </select>
            {selCompany && (
              <select
                value={values.line}
                onChange={(e) => onChange({ line: e.target.value, station: '' })}
                className="form-input py-1 text-xs"
              >
                <option value="">路線: すべて</option>
                {railLines.filter((l) => visibleRail(`l${l.name}`, l.name, values.line)).map((l) => (
                  <option key={l.name} value={l.name}>
                    {railLabel(`l${l.name}`, l.name)}
                  </option>
                ))}
              </select>
            )}
            {values.line && railStations.length > 0 && (
              <select
                value={values.station}
                onChange={(e) => onChange({ station: e.target.value })}
                className="form-input py-1 text-xs"
              >
                <option value="">駅: すべて</option>
                {railStations.filter((s) => visibleRail(`s${s}`, s, values.station)).map((s) => (
                  <option key={s} value={s}>{railLabel(`s${s}`, s)}</option>
                ))}
              </select>
            )}
          </div>

          <input
            type="search"
            value={inputQ}
            onChange={(e) => setInputQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onChange({ q: inputQ.trim() });
            }}
            onBlur={() => {
              const trimmed = inputQ.trim();
              if (trimmed !== values.q) onChange({ q: trimmed });
            }}
            placeholder="検索"
            className="form-input py-1 text-xs w-64"
          />
        </div>
      </div>

      {/* エリアタグ行（常時表示） */}
      <div className="space-y-1.5">
        {/* 親エリアタグ */}
        <div className="flex flex-wrap gap-1.5">
          {sortByCount(getParentAreas(areaDefs)).filter((a) => visibleArea(a.slug, selParent)).map((a) => {
            const c = AREA_ROOT_COLOR[a.slug] ?? AREA_FALLBACK_COLOR;
            const isActive = selParent === a.slug;
            return (
              <button
                key={a.slug}
                type="button"
                onClick={() => onChange({ area: isActive ? '' : a.slug })}
                style={isActive ? { backgroundColor: c.bg, color: c.text } : undefined}
                className={[
                  'inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium transition-colors',
                  isActive ? 'ring-1 ring-inset ring-current/20' : 'bg-ink/5 text-ink/50 hover:bg-ink/10 hover:text-ink/70',
                ].join(' ')}
              >
                {areaLabel(a.slug, a.name)}
              </button>
            );
          })}
          {/* エリア未割り当て（⚠なし）絞り込み（行の右端）。0件時は非表示・選択中は赤地白抜き */}
          {visibleArea('none', areaSlug) && (
            <button
              type="button"
              onClick={() => onChange({ area: areaSlug === 'none' ? '' : 'none' })}
              className={[
                'inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-xs font-medium transition-colors',
                areaSlug === 'none' ? 'bg-red-500 text-white' : 'bg-ink/5 text-ink/50 hover:bg-ink/10 hover:text-ink/70',
              ].join(' ')}
            >
              <AlertTriangle size={10} strokeWidth={2.5} className="shrink-0" />
              {areaLabel('none', 'なし')}
            </button>
          )}
          {/* 絞り込みなしのときはここ（エリア行の右端）に「終了を表示」を出して行数を節約 */}
          {closedToggleInAreaRow && closedToggleNode}
        </div>

        {/* 子エリアタグ（親選択後に展開） */}
        {selParent && childAreas.filter((a) => visibleArea(a.slug, selChild)).length > 0 && (
          <div className="flex flex-wrap gap-1.5 border-l-2 border-ink/10 pl-3">
            {sortByCount(childAreas).filter((a) => visibleArea(a.slug, selChild)).map((a) => {
              const c = AREA_ROOT_COLOR[selParent] ?? AREA_FALLBACK_COLOR;
              const isActive = selChild === a.slug;
              return (
                <button
                  key={a.slug}
                  type="button"
                  onClick={() => onChange({ area: isActive ? selParent : a.slug })}
                  style={isActive ? { backgroundColor: c.bg, color: c.text } : undefined}
                  className={[
                    'inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-xs font-medium transition-colors',
                    isActive ? 'ring-1 ring-inset ring-current/20' : 'bg-ink/5 text-ink/50 hover:bg-ink/10 hover:text-ink/70',
                  ].join(' ')}
                >
                  <MapPin size={10} strokeWidth={2.5} />
                  {areaLabel(a.slug, a.name)}
                </button>
              );
            })}
          </div>
        )}

        {/* 孫エリアタグ（子選択後に展開） */}
        {selChild && grandAreas.filter((a) => visibleArea(a.slug, selGrand)).length > 0 && (
          <div className="flex flex-wrap gap-1.5 border-l-2 border-ink/10 pl-6">
            {sortByCount(grandAreas).filter((a) => visibleArea(a.slug, selGrand)).map((a) => {
              const c = AREA_ROOT_COLOR[selParent] ?? AREA_FALLBACK_COLOR;
              const isActive = selGrand === a.slug;
              return (
                <button
                  key={a.slug}
                  type="button"
                  onClick={() => onChange({ area: isActive ? selChild : a.slug })}
                  style={isActive ? { backgroundColor: c.bg, color: c.text } : undefined}
                  className={[
                    'inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-xs font-medium transition-colors',
                    isActive ? 'ring-1 ring-inset ring-current/20' : 'bg-ink/5 text-ink/50 hover:bg-ink/10 hover:text-ink/70',
                  ].join(' ')}
                >
                  <span className="inline-block h-1 w-1 shrink-0 rounded-full bg-current" />
                  {areaLabel(a.slug, a.name)}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 最下段: アクティブフィルターチップ（左）+「終了を表示」（右下）。
          トグルがエリア行に出ているときは最下段には出さない */}
      {hasActiveFilter && (
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          {activeChips.map((chip) =>
            chip.area ? (
              <span
                key={chip.id}
                style={{ backgroundColor: chip.area.bg, color: chip.area.text }}
                className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-xs font-medium"
              >
                {chip.areaIsNone
                  ? <AlertTriangle size={10} strokeWidth={2.5} className="shrink-0" />
                  : chip.areaIsGrand
                    ? <span className="inline-block h-1 w-1 shrink-0 rounded-full bg-current" />
                    : <MapPin size={10} strokeWidth={2.5} />
                }
                {chip.label}
                <button
                  type="button"
                  onClick={chip.onRemove}
                  className="ml-0.5 leading-none opacity-50 hover:opacity-100"
                  aria-label="エリア絞り込みを解除"
                >
                  ×
                </button>
              </span>
            ) : (
              <span
                key={chip.id}
                className="inline-flex items-center gap-1 rounded border border-ink/20 bg-white px-2 py-0.5 text-xs text-ink/80"
              >
                {chip.label}
                <button
                  type="button"
                  onClick={chip.onRemove}
                  className="leading-none text-ink/35 hover:text-ink"
                  aria-label="絞り込みを解除"
                >
                  ×
                </button>
              </span>
            )
          )}
          <button
            type="button"
            onClick={clearAll}
            className="px-1 text-xs text-ink/35 hover:text-ink hover:underline"
          >
            すべてクリア
          </button>
          </div>

          {!closedToggleInAreaRow && closedToggleNode}
        </div>
      )}
    </div>
  );
}
