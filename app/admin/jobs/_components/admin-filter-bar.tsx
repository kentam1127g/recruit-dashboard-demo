'use client';

// 管理画面リストページ共通の絞り込みバー（元 app/admin/_components/admin-filter-bar.tsx の移植）。
// 元から完全クライアント実装（useSearchParams + router.push）のため静的エクスポートでもそのまま動く。
// デモでは店舗名サジェスト検索（shopSearch / ShopSearchInput）のみ未移植（このページで未使用）。

import type { ReactNode, ReactElement } from 'react';
import { useState, useEffect, useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { MapPin, ListFilter, ChevronRight, ChevronDown, ChevronUp, AlertTriangle } from 'lucide-react';
import { getParentAreas, getChildAreas, getAreaAncestors, getAreaBySlug, type AreaDef } from '@/lib/constants/areas';
import { RAIL_COMPANIES, getRailCompany } from '@/lib/constants/rail';
import { AREA_ROOT_COLOR, AREA_FALLBACK_COLOR } from '@/components/ui/area-badge';

/** count を渡すと 0 件の選択肢は非表示になる（選択中は残る）。固定語彙（ステータス等）は count を渡さず常時表示する */
export type FilterOption = {
  value: string;
  label: string;
  count?: number;
  /** タグスタイル時に表示するアイコン */
  icon?: ReactElement;
  /** タグスタイル・アクティブ時のクラス（デフォルト: border-ink bg-ink text-white） */
  activeClassName?: string;
};
export type FilterOptionGroup = { label: string; options: FilterOption[] };

/** 絞り込み1項目分の定義。options（フラット）か groups（グループ見出し付き）のどちらかを渡す */
export type FilterDef = {
  key:      string;
  /** 見出しラベル（"ステータス" 等） */
  label:    string;
  options?: FilterOption[];
  groups?:  FilterOptionGroup[];
  /** 'tag' を指定するとセレクターの代わりにタグ行として上部に表示する */
  style?:   'tag';
  /** タグ行を左インデント表示（エリア子タグと同様の字下げ。親タグ選択時の展開サブタグ用） */
  indent?:  boolean;
  /**
   * タグボタンの見た目。
   * 'pill'（デフォルト）: 丸形バッジ（border + bg）
   * 'text': テキストのみ、選択時に activeClassName の色が乗る
   */
  tagVariant?: 'pill' | 'text';
  /** このフィルターが変更されたときに同時にクリアする URL パラメータキー（依存フィルターの連動解除） */
  clearOnChange?: string[];
};

type Props = {
  basePath:         string;
  /** 常時表示の絞り込み（セレクト） */
  filters?:         FilterDef[];
  /** エリア絞り込み（親→子→孫のタグ式インライン展開。?area= に最も深い選択 slug を保持） */
  areaFilter?:      boolean;
  /** エリア定義。areaFilter を使うページは getCachedAreaDefs の結果を渡す */
  areaDefs?:        AreaDef[];
  /** エリア slug → 件数。渡すと各タグに (n) を表示する */
  areaCounts?:      Record<string, number>;
  /** 折りたたみ（詳細絞り込み）内の絞り込み（チップ一覧） */
  advancedFilters?: FilterDef[];
  /** 詳細絞り込みコンテナ最下部にフリーワード検索を表示する */
  searchable?:      boolean;
  /** フリーワード検索の URL param キー（デフォルト 'q'） */
  searchKey?:       string;
  /** フリーワード検索の行ラベル（デフォルト '検索'） */
  searchLabel?:     string;
  /** フリーワード検索のサジェスト候補（datalist で表示） */
  searchSuggestions?: string[];
  /** 日付範囲絞り込み（?from= / ?to=）を表示する */
  dateRange?:       boolean;
  /** 沿線絞り込み（会社→路線→駅の3段カスケードセレクト。?company= / ?line= / ?station= に保持） */
  railFilter?:      boolean;
  /** 沿線の件数。キーは `c{company_cd}` / `l{line_cd}` / `s{駅名}`。渡すと各 option に (n) を表示する */
  railCounts?:      Record<string, number>;
  /** true のとき沿線セレクターをセレクター行にインライン表示（詳細絞り込みコンテナを使わない） */
  railInline?:      boolean;
  /** セレクター行の右端に配置するアクション（追加ボタン等） */
  action?:          ReactNode;
  /** セレクター行に追加するテキスト検索（searchable とは別枠） */
  extraSearch?:     { key: string; placeholder: string; suggestions?: string[] };
  /** 「終了を表示する」チェックボックスを表示する。?showClosed=1 で ON */
  showClosedToggle?: boolean;
  /** URL パラメータ由来の ID 絞り込みチップ。label は呼び出し元で解決済みの表示名 */
  idChips?: { key: string; label: string }[];
};

/**
 * 管理画面リストページ共通の絞り込みバー。
 * areaFilter は親→子→孫タグのインライン展開（セレクター行の下に配置）。
 * railInline=true のとき沿線セレクターをセレクター行に表示し詳細コンテナを使わない。
 */
export function AdminFilterBar({
  basePath,
  filters = [],
  areaFilter = false,
  areaDefs,
  areaCounts,
  advancedFilters = [],
  searchable = false,
  searchKey = 'q',
  searchLabel = '検索',
  searchSuggestions,
  dateRange = false,
  railFilter = false,
  railCounts,
  railInline = false,
  action,
  extraSearch,
  showClosedToggle = false,
  idChips = [],
}: Props) {
  const router = useRouter();
  const sp     = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const hasRailValue = railFilter && !!(sp.get('company') || sp.get('line') || sp.get('station'));
  const hasDateValue = dateRange && !!(sp.get('from') || sp.get('to'));

  const activeAdvancedCount =
    advancedFilters.filter((f) => sp.get(f.key)).length +
    (hasRailValue && !railInline ? 1 : 0);

  const [advancedOpen, setAdvancedOpen] = useState(activeAdvancedCount > 0);

  const [inputQ,  setInputQ]  = useState(sp.get(searchKey) ?? '');
  const [inputQ2, setInputQ2] = useState(extraSearch ? (sp.get(extraSearch.key) ?? '') : '');
  useEffect(() => { setInputQ(sp.get(searchKey) ?? ''); }, [sp, searchKey]);
  useEffect(() => { if (extraSearch) setInputQ2(sp.get(extraSearch.key) ?? ''); }, [sp, extraSearch?.key]); // eslint-disable-line react-hooks/exhaustive-deps

  function push(next: URLSearchParams) {
    const qs = next.toString();
    startTransition(() => {
      router.push(qs ? `${basePath}?${qs}` : basePath);
    });
  }

  function update(key: string, value: string) {
    updateMany([[key, value]]);
  }

  function updateMany(entries: [string, string][]) {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of entries) {
      if (v) next.set(k, v); else next.delete(k);
    }
    // フィルタ変更後は1ページ目に戻す（page を残すと絞り込み後に存在しないページを指す）
    next.delete('page');
    push(next);
  }

  function clearAll() {
    const next = new URLSearchParams(sp.toString());
    for (const f of [...filters, ...advancedFilters]) next.delete(f.key);
    if (areaFilter)        next.delete('area');
    if (searchable)        next.delete(searchKey);
    if (extraSearch)       next.delete(extraSearch.key);
    if (showClosedToggle)  next.delete('showClosed');
    if (dateRange)         for (const k of ['from', 'to']) next.delete(k);
    if (railFilter)        for (const k of ['company', 'line', 'station']) next.delete(k);
    for (const c of idChips) next.delete(c.key);
    next.delete('page');
    push(next);
  }

  const hasActiveFilter =
    [...filters, ...advancedFilters].some((f) => sp.get(f.key)) ||
    (areaFilter   && !!sp.get('area')) ||
    (searchable   && !!sp.get(searchKey)) ||
    (extraSearch  && !!sp.get(extraSearch.key)) ||
    idChips.some((c) => !!sp.get(c.key)) ||
    hasDateValue ||
    hasRailValue;

  // エリアカスケード: ?area= の slug から祖先をたどり [親, 子, 孫] の選択状態を復元する
  const areaSlug   = areaFilter ? (sp.get('area') ?? '') : '';
  const areaChain  = areaSlug ? getAreaAncestors(areaSlug, areaDefs).reverse() : [];
  const selParent  = areaChain[0] ?? '';
  const selChild   = areaChain[1] ?? '';
  const selGrand   = areaChain[2] ?? '';
  const childAreas = selParent ? getChildAreas(selParent, areaDefs) : [];
  const grandAreas = selChild  ? getChildAreas(selChild, areaDefs)  : [];

  const areaLabel = (slug: string, name: string) =>
    areaCounts ? `${name} (${areaCounts[slug] ?? 0})` : name;

  const visibleArea = (slug: string, selected: string) =>
    !areaCounts || (areaCounts[slug] ?? 0) > 0 || slug === selected;

  const sortByCount = <T extends { slug: string }>(areas: T[]): T[] =>
    areaCounts
      ? [...areas].sort((a, b) => (areaCounts[b.slug] ?? 0) - (areaCounts[a.slug] ?? 0))
      : areas;

  const visibleOptions = (def: FilterDef, options: FilterOption[]) =>
    options.filter((o) => o.count === undefined || o.count > 0 || sp.get(def.key) === o.value);

  // 沿線カスケード
  const selCompanyCd = railFilter ? (sp.get('company') ?? '') : '';
  const selLineCd    = railFilter ? (sp.get('line') ?? '')    : '';
  const selStation   = railFilter ? (sp.get('station') ?? '') : '';
  const selCompany   = selCompanyCd ? getRailCompany(Number(selCompanyCd)) : undefined;
  const railLines    = selCompany?.lines ?? [];
  const railStations = selLineCd
    ? railLines.find((l) => String(l.line_cd) === selLineCd)?.stations ?? []
    : [];

  const railLabel = (key: string, name: string) =>
    railCounts ? `${name} (${railCounts[key] ?? 0})` : name;

  const visibleRail = (key: string, value: string, selected: string) =>
    !railCounts || (railCounts[key] ?? 0) > 0 || value === selected;

  // アクティブフィルターチップ
  type Chip = { id: string; label: ReactNode; onRemove: () => void; area?: { bg: string; text: string }; areaIsGrand?: boolean; areaIsNone?: boolean };
  const activeChips: Chip[] = [];

  if (areaFilter && areaSlug === 'none') {
    // エリア未割り当て絞り込み（AreaNoneBadge と同じ赤地白抜き）
    activeChips.push({
      id: 'area',
      label: 'なし',
      onRemove: () => update('area', ''),
      area: { bg: '#ef4444', text: '#ffffff' },
      areaIsNone: true,
    });
  } else if (areaFilter && areaSlug) {
    const deepestSlug = selGrand || selChild || selParent;
    const deepestName = getAreaBySlug(deepestSlug, areaDefs)?.name ?? deepestSlug;
    activeChips.push({
      id: 'area',
      label: deepestName,
      onRemove: () => update('area', ''),
      area: AREA_ROOT_COLOR[selParent] ?? AREA_FALLBACK_COLOR,
      areaIsGrand: !!selGrand,
    });
  }
  // ID 絞り込みチップ（label は呼び出し元で解決済み）
  for (const c of idChips) {
    if (!sp.get(c.key)) continue;
    activeChips.push({
      id: `id-${c.key}`,
      label: c.label,
      onRemove: () => update(c.key, ''),
    });
  }
  for (const def of [...filters, ...advancedFilters]) {
    const val = sp.get(def.key);
    if (!val) continue;
    const allOpts = def.groups ? def.groups.flatMap((g) => g.options) : (def.options ?? []);
    const optLabel = allOpts.find((o) => o.value === val)?.label ?? val;
    activeChips.push({
      id: def.key,
      label: <><span className="text-ink/45">{def.label}:</span> {optLabel}</>,
      onRemove: () => update(def.key, ''),
    });
  }
  if (searchable && sp.get(searchKey)) {
    activeChips.push({
      id: 'search',
      label: <><span className="text-ink/45">{searchLabel}:</span> {sp.get(searchKey)}</>,
      onRemove: () => { setInputQ(''); update(searchKey, ''); },
    });
  }
  if (extraSearch && sp.get(extraSearch.key)) {
    activeChips.push({
      id: `extra-${extraSearch.key}`,
      label: <><span className="text-ink/45">{extraSearch.placeholder}:</span> {sp.get(extraSearch.key)}</>,
      onRemove: () => { setInputQ2(''); update(extraSearch.key, ''); },
    });
  }
  if (dateRange && (sp.get('from') || sp.get('to'))) {
    const from = sp.get('from') ?? '';
    const to   = sp.get('to')   ?? '';
    const dateLabel = from && to ? `${from} 〜 ${to}` : from ? `${from} 以降` : `${to} 以前`;
    activeChips.push({
      id: 'date',
      label: <><span className="text-ink/45">期間:</span> {dateLabel}</>,
      onRemove: () => updateMany([['from', ''], ['to', '']]),
    });
  }
  if (railFilter && hasRailValue) {
    if (selStation) {
      activeChips.push({
        id: 'rail',
        label: <><span className="text-ink/45">駅:</span> {selStation}</>,
        onRemove: () => updateMany([['company', ''], ['line', ''], ['station', '']]),
      });
    } else if (selLineCd) {
      const lineName = railLines.find((l) => String(l.line_cd) === selLineCd)?.name ?? selLineCd;
      activeChips.push({
        id: 'rail',
        label: <><span className="text-ink/45">路線:</span> {lineName}</>,
        onRemove: () => updateMany([['company', selCompanyCd], ['line', ''], ['station', '']]),
      });
    } else if (selCompanyCd) {
      activeChips.push({
        id: 'rail',
        label: <><span className="text-ink/45">鉄道会社:</span> {selCompany?.name ?? selCompanyCd}</>,
        onRemove: () => updateMany([['company', ''], ['line', ''], ['station', '']]),
      });
    }
  }

  function renderChip(def: FilterDef, opt: FilterOption) {
    const isActive = sp.get(def.key) === opt.value;
    return (
      <button
        key={opt.value}
        type="button"
        onClick={() => update(def.key, isActive ? '' : opt.value)}
        className={`rounded border px-2 py-0.5 text-xs transition-colors ${
          isActive
            ? 'border-ink bg-ink text-white'
            : 'border-ink/15 bg-white text-ink/60 hover:border-ink/40 hover:text-ink'
        }`}
      >
        {opt.label}
      </button>
    );
  }

  // railInline=true のとき沿線は詳細コンテナに入れない
  const hasAdvancedSection = advancedFilters.length > 0 || (railFilter && !railInline);
  const datalistId = searchSuggestions ? `filter-suggest-${searchKey}` : undefined;

  // 沿線セレクター（inline / advanced 共通 JSX）
  function renderRailSelects() {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <select
          value={selCompanyCd}
          onChange={(e) => updateMany([['company', e.target.value], ['line', ''], ['station', '']])}
          className="form-input py-1 text-xs"
        >
          <option value="">鉄道会社: すべて</option>
          {RAIL_COMPANIES.filter((c) => visibleRail(`c${c.company_cd}`, String(c.company_cd), selCompanyCd)).map((c) => (
            <option key={c.company_cd} value={c.company_cd}>
              {railLabel(`c${c.company_cd}`, c.name)}
            </option>
          ))}
        </select>
        {selCompany && (
          <select
            value={selLineCd}
            onChange={(e) => updateMany([['line', e.target.value], ['station', '']])}
            className="form-input py-1 text-xs"
          >
            <option value="">路線: すべて</option>
            {railLines.filter((l) => visibleRail(`l${l.line_cd}`, String(l.line_cd), selLineCd)).map((l) => (
              <option key={l.line_cd} value={l.line_cd}>
                {railLabel(`l${l.line_cd}`, l.name)}
              </option>
            ))}
          </select>
        )}
        {selLineCd && railStations.length > 0 && (
          <select
            value={selStation}
            onChange={(e) => update('station', e.target.value)}
            className="form-input py-1 text-xs"
          >
            <option value="">駅: すべて</option>
            {railStations.filter((s) => visibleRail(`s${s}`, s, selStation)).map((s) => (
              <option key={s} value={s}>{railLabel(`s${s}`, s)}</option>
            ))}
          </select>
        )}
      </div>
    );
  }

  const tagStyleFilters    = filters.filter((f) => f.style === 'tag');
  const selectStyleFilters = filters.filter((f) => f.style !== 'tag');

  // 「終了を表示」トグル。絞り込みなし=エリアタグ行の右端 / 絞り込みあり or エリア行なし=最下段右端
  const closedToggleNode = showClosedToggle ? (
    <label className="ml-auto flex shrink-0 cursor-pointer items-center gap-1.5 text-xs text-ink/50 select-none">
      <input
        type="checkbox"
        checked={sp.get('showClosed') === '1'}
        onChange={(e) => update('showClosed', e.target.checked ? '1' : '')}
        className="rounded"
      />
      終了を表示
    </label>
  ) : null;
  const closedToggleInAreaRow = !!closedToggleNode && areaFilter && !hasActiveFilter;

  // 詳細絞り込み展開パネル（沿線・業種・タグ等）。
  // エリアフィルタありのページではエリアタグ行より上（トップ行直下）に出す
  const advancedPanel = hasAdvancedSection && advancedOpen ? (
    <div className="space-y-2 pt-1">
      {railFilter && !railInline && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="w-12 shrink-0 text-xs font-semibold text-ink/50">沿線</span>
          {renderRailSelects()}
        </div>
      )}

      {advancedFilters.map((def) => (
        <div key={def.key} className="flex flex-wrap items-baseline gap-x-3 gap-y-1.5">
          <span className="w-12 shrink-0 text-xs font-semibold text-ink/50">{def.label}</span>
          <div className="min-w-0 flex-1 space-y-1.5">
            {def.groups ? (
              def.groups.map((g) => (
                <div key={g.label} className="flex flex-wrap items-center gap-1.5">
                  <span className="w-20 shrink-0 text-2xs text-ink/40">{g.label}</span>
                  {visibleOptions(def, g.options).map((o) => renderChip(def, o))}
                </div>
              ))
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {visibleOptions(def, def.options ?? []).map((o) => renderChip(def, o))}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  ) : null;

  return (
    <div className={`w-full space-y-2 transition-opacity duration-150${isPending ? ' opacity-50 pointer-events-none' : ''}`}>

      {/* セレクター行 + アクション */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {/* 絞り込みアイコン + プレーンテキスト + 全アクティブフィルター数（activeChips と同数・赤丸白抜き） */}
          <span className="flex shrink-0 items-center gap-1">
            <ListFilter size={14} strokeWidth={1.75} className="shrink-0 text-ink/40" />
            <span className="text-xs text-ink/70">絞り込み</span>
            {activeChips.length > 0 && (
              <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-xs font-bold leading-none text-white">
                {activeChips.length}
              </span>
            )}
          </span>
          {selectStyleFilters.map((def) => (
            <select
              key={def.key}
              value={sp.get(def.key) ?? ''}
              onChange={(e) => update(def.key, e.target.value)}
              className="form-input py-1 text-xs"
            >
              <option value="">{def.label}: すべて</option>
              {visibleOptions(def, def.options ?? []).map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          ))}

          {/* 沿線インライン（railInline=true のとき） */}
          {railFilter && railInline && renderRailSelects()}

          {searchable && (
            <>
              <input
                type="search"
                list={datalistId}
                value={inputQ}
                onChange={(e) => setInputQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') update(searchKey, inputQ.trim());
                }}
                onBlur={() => {
                  const trimmed = inputQ.trim();
                  if (trimmed !== (sp.get(searchKey) ?? '')) update(searchKey, trimmed);
                }}
                placeholder={searchLabel}
                className="form-input py-1 text-xs w-64"
              />
              {datalistId && (
                <datalist id={datalistId}>
                  {[...new Set(searchSuggestions)].map((s) => <option key={s} value={s} />)}
                </datalist>
              )}
            </>
          )}

          {extraSearch && (
            <>
              <input
                type="search"
                list={extraSearch.suggestions ? `extra-suggest-${extraSearch.key}` : undefined}
                value={inputQ2}
                onChange={(e) => setInputQ2(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') update(extraSearch.key, inputQ2.trim());
                }}
                onBlur={() => {
                  const trimmed = inputQ2.trim();
                  if (trimmed !== (sp.get(extraSearch.key) ?? '')) update(extraSearch.key, trimmed);
                }}
                placeholder={extraSearch.placeholder}
                className="form-input py-1 text-xs w-48"
              />
              {extraSearch.suggestions && (
                <datalist id={`extra-suggest-${extraSearch.key}`}>
                  {[...new Set(extraSearch.suggestions)].map((s) => <option key={s} value={s} />)}
                </datalist>
              )}
            </>
          )}

        </div>

        <div className="flex shrink-0 items-center gap-2">
          {dateRange && (
            <>
              <input
                type="date"
                value={sp.get('from') ?? ''}
                onChange={(e) => update('from', e.target.value)}
                onClick={(e) => { try { (e.currentTarget as HTMLInputElement).showPicker(); } catch {} }}
                className="form-input cursor-pointer py-1 text-xs [&::-webkit-calendar-picker-indicator]:cursor-pointer"
              />
              <span className="text-xs text-ink/40">〜</span>
              <input
                type="date"
                value={sp.get('to') ?? ''}
                onChange={(e) => update('to', e.target.value)}
                onClick={(e) => { try { (e.currentTarget as HTMLInputElement).showPicker(); } catch {} }}
                className="form-input cursor-pointer py-1 text-xs [&::-webkit-calendar-picker-indicator]:cursor-pointer"
              />
            </>
          )}
          {action}

          {/* 詳細条件トグル（コンテナ右上）。体裁はセレクターと同じ form-input */}
          {hasAdvancedSection && !tagStyleFilters.length && (
            <button
              type="button"
              onClick={() => setAdvancedOpen((v) => !v)}
              // 高さは固定 px にしない（admin スコープの em スケールで select の高さが変わるため）。
              // チェブロンは -my-1 で行高への寄与を打ち消し、高さは常にテキスト行=select と同じになる
              className={[
                'form-input flex shrink-0 cursor-pointer items-center gap-1 py-1 pr-3 text-xs transition-colors',
                advancedOpen ? 'border-ink/40 bg-ink/5' : 'hover:border-ink/40',
              ].join(' ')}
            >
              詳細条件
              {/* セレクター矢印（実寸10px）と見た目を揃える: lucide は 24px ビューボックスに
                  矢印を描くため size=16 で実寸約10px になる */}
              {advancedOpen
                ? <ChevronUp size={16} strokeWidth={1.75} className="-my-1 text-[#888]" />
                : <ChevronDown size={16} strokeWidth={1.75} className="-my-1 text-[#888]" />}
            </button>
          )}
        </div>
      </div>

      {/* 詳細絞り込みパネル: エリアありページではエリアタグ行より上に出す */}
      {areaFilter && advancedPanel}

      {/* エリアタグ行（areaFilter=true のとき常時表示） */}
      {areaFilter && (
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
                  onClick={() => updateMany([['area', isActive ? '' : a.slug]])}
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
            {/* エリア未割り当て（⚠なし）絞り込み。0件時は非表示・選択中は赤地白抜き */}
            {visibleArea('none', areaSlug) && (
              <button
                type="button"
                onClick={() => updateMany([['area', areaSlug === 'none' ? '' : 'none']])}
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
                    onClick={() => updateMany([['area', isActive ? selParent : a.slug]])}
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
                    onClick={() => updateMany([['area', isActive ? selChild : a.slug]])}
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
      )}

      {/* タグ絞り込み行（FilterDef の style === 'tag' のもの） */}
      {tagStyleFilters.length > 0 && (
        <div className="flex flex-col gap-1.5">
          {tagStyleFilters.map((def, i) => (
            <div key={def.key} className={def.indent ? 'flex flex-wrap items-center gap-1.5 border-l-2 border-ink/10 pl-3' : 'flex flex-wrap items-center gap-1.5'}>
              {(def.options ?? []).map((opt) => {
                const isActive = sp.get(def.key) === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      const extras: [string, string][] = (def.clearOnChange ?? []).map(k => [k, '']);
                      updateMany([[def.key, isActive ? '' : opt.value], ...extras]);
                    }}
                    className={def.tagVariant === 'text'
                      ? [
                          'inline-flex items-center gap-1 px-1 py-0.5 text-2xs font-semibold transition-colors',
                          isActive
                            ? (opt.activeClassName ?? 'text-ink')
                            : 'text-ink/35 hover:text-ink/60',
                        ].join(' ')
                      : [
                          'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-2xs font-semibold transition-colors',
                          isActive
                            ? (opt.activeClassName ?? 'border-ink bg-ink text-white')
                            : 'border-ink/15 bg-white text-ink/60 hover:border-ink/40 hover:text-ink',
                        ].join(' ')
                    }
                  >
                    {opt.icon}
                    {opt.label}
                  </button>
                );
              })}
              {hasAdvancedSection && !def.indent && (i === tagStyleFilters.length - 1 || !!tagStyleFilters[i + 1]?.indent) && (
                <button
                  type="button"
                  onClick={() => setAdvancedOpen((v) => !v)}
                  className={[
                    'inline-flex shrink-0 items-center gap-1 rounded border px-2 py-0.5 text-2xs font-semibold transition-colors',
                    advancedOpen
                      ? 'border-ink/30 bg-ink/5 text-ink/70'
                      : 'border-ink/15 text-ink/50 hover:border-ink/30 hover:text-ink/70',
                  ].join(' ')}
                >
                  {advancedOpen ? <ChevronDown size={11} strokeWidth={2} /> : <ChevronRight size={11} strokeWidth={2} />}
                  詳細条件
                  {activeAdvancedCount > 0 && (
                    <span className="ml-0.5 font-semibold text-ink">({activeAdvancedCount})</span>
                  )}
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 詳細絞り込みパネル: エリアなしページでは従来どおり末尾に出す */}
      {!areaFilter && advancedPanel}

      {/* 最下段: アクティブフィルターチップ（左）+「終了を表示」（コンテナ右下）。
          トグルがエリア行に出ているときは最下段には出さない */}
      {(hasActiveFilter || (!!closedToggleNode && !closedToggleInAreaRow)) && (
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
          {hasActiveFilter && (
            <button
              type="button"
              onClick={clearAll}
              className="px-1 text-xs text-ink/35 hover:text-ink hover:underline"
            >
              すべてクリア
            </button>
          )}
          </div>

          {!closedToggleInAreaRow && closedToggleNode}
        </div>
      )}
    </div>
  );
}
