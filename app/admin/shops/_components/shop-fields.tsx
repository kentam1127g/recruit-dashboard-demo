'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { searchStations, type StationResult } from '@/lib/mock/stations';
import { lookupPostalCode } from '@/lib/mock/postal';
import { getLeafSlugSet, getAreaDefsForShop, getAllStationNamesForArea, type AreaDef } from '@/lib/constants/areas';
import { fetchAreaDefsAction } from '@/app/admin/shops/[id]/actions';
import { AreaBadge, AreaNoneBadge, AreaBadgeSkeleton } from '@/components/ui/area-badge';
import { SHOP_GENRES } from '@/lib/constants/shop-genres';
import { NotificationEmailsInput } from '@/app/admin/shops/_components/notification-emails-input';

export type StationAccess = {
  station: string;
  lines: string[];
  walk_minutes: number | null;
};

export type ShopFieldValues = {
  name:               string;
  postal_code:        string;
  prefecture:         string;
  city:               string;
  address_line1:      string;
  address_line2:      string;
  tel:                string;
  notification_email: string;
  line_direct_url:    string;
  map_embed_url:      string;
  station_accesses:   StationAccess[];
  access_note:        string;
  genreId:            number | null;
};

type Props = {
  values:     ShopFieldValues;
  onChange:   (key: keyof ShopFieldValues, val: string | number | null | StationAccess[]) => void;
  autoFocus?: boolean;
  /** 応募受付先（電話・メール・LINE）を非表示にする */
  hideContactFields?: boolean;
};


const EMPTY_STATION: StationAccess = { station: '', lines: [], walk_minutes: null };

// エリア定義のクライアント側モジュールキャッシュ（SWR 方式）。
// 2回目以降のマウントではキャッシュを即表示し、TTL を過ぎていたら裏で再取得して差し替える
const AREA_DEFS_TTL_MS = 60_000;
let areaDefsCache: AreaDef[] | null = null;
let areaDefsFetchedAt = 0;
let areaDefsPromise: Promise<AreaDef[]> | null = null;
function loadAreaDefs(): Promise<AreaDef[]> {
  if (!areaDefsPromise) {
    areaDefsPromise = fetchAreaDefsAction()
      .then((defs) => { areaDefsCache = defs; areaDefsFetchedAt = Date.now(); return defs; })
      .finally(() => { areaDefsPromise = null; });
  }
  return areaDefsPromise;
}

function toHalfWidth(s: string) {
  return s.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0));
}

export function ShopFields({ values, onChange, autoFocus, hideContactFields }: Props) {
  const [postalLoading, setPostalLoading] = useState(false);
  const [postalError,   setPostalError]   = useState('');
  // 各行の検索クエリ・候補・候補ドロップダウン表示・路線選択UIの開閉状態
  const [queries,      setQueries]      = useState<Record<number, string>>({});
  const [candidates,   setCandidates]   = useState<Record<number, StationResult[]>>({});
  const [dropdownOpen, setDropdownOpen] = useState<Record<number, boolean>>({});
  const [openIdx,      setOpenIdx]      = useState<number | null>(null);
  const [presetSlug,   setPresetSlug]   = useState('');
  // エリア定義。モジュールキャッシュがあれば即時、なければマウント時に取得
  const [areaDefs,     setAreaDefs]     = useState<AreaDef[] | null>(() => areaDefsCache);
  const [areaDefsError, setAreaDefsError] = useState(false);
  const debounceRefs   = useRef<Record<number, ReturnType<typeof setTimeout>>>({});
  const initializedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    // 新鮮なキャッシュがあれば往復しない（useState 初期値で反映済み）。
    // stale ならキャッシュ表示は維持したまま裏で再取得して差し替える（SWR）
    if (areaDefsCache && Date.now() - areaDefsFetchedAt < AREA_DEFS_TTL_MS) return;
    let ignore = false;
    void loadAreaDefs()
      .then((defs) => { if (!ignore) setAreaDefs(defs); })
      .catch(() => { if (!ignore && !areaDefsCache) setAreaDefsError(true); });
    return () => { ignore = true; };
  }, []);

  useEffect(() => {
    const refs = debounceRefs.current;
    return () => Object.values(refs).forEach(clearTimeout);
  }, []);

  // 既存データをロードしたとき（マウント時・店舗切り替え時）に
  // 駅名が設定済みの行は自動で検索して路線候補をセット
  // ヶ/ヵ → ケ/カ に正規化してから検索（旧表記が残っている場合も候補を取得できる）
  useEffect(() => {
    values.station_accesses.forEach((station, idx) => {
      const key = `${idx}:${station.station}`;
      if (!station.station.trim() || initializedRef.current.has(key)) return;
      initializedRef.current.add(key);
      const q = station.station.replace(/ヶ/g, 'ケ').replace(/ヵ/g, 'カ');
      searchStations(q)
        .then((data) => setCandidates((c) => ({ ...c, [idx]: data })))
        .catch(() => {});
    });
  }, [values.station_accesses]);

  // candidates が確定したとき、完全一致かつ lines 未設定なら全線を自動選択
  useEffect(() => {
    values.station_accesses.forEach((station, idx) => {
      if (station.lines.length > 0) return;
      const exact = (candidates[idx] ?? []).find((c) => c.station === station.station);
      if (exact) updateStation(idx, { lines: exact.lines });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidates]);

  function handlePostalChange(raw: string) {
    const digits = raw.replace(/\D/g, '').slice(0, 7);
    const formatted = digits.length > 3
      ? `${digits.slice(0, 3)}-${digits.slice(3)}`
      : digits;
    onChange('postal_code', formatted);
    if (digits.length === 7) void fillFromPostal(digits);
  }

  async function fillFromPostal(digits: string) {
    setPostalLoading(true);
    setPostalError('');
    try {
      const result = await lookupPostalCode(digits);
      if (result) {
        onChange('prefecture',    result.prefecture);
        onChange('city',          result.city);
        onChange('address_line1', result.town);
      } else {
        setPostalError('住所が見つかりませんでした');
      }
    } catch {
      setPostalError('住所の取得に失敗しました');
    } finally {
      setPostalLoading(false);
    }
  }

  function updateStation(idx: number, patch: Partial<StationAccess>) {
    const next = values.station_accesses.map((s, i) =>
      i === idx ? { ...s, ...patch } : s
    );
    onChange('station_accesses', next);
  }

  function addStation() {
    onChange('station_accesses', [...values.station_accesses, { ...EMPTY_STATION }]);
  }

  function removeStation(idx: number) {
    onChange('station_accesses', values.station_accesses.filter((_, i) => i !== idx));
    setQueries((q)      => { const n = { ...q }; delete n[idx]; return n; });
    setCandidates((c)   => { const n = { ...c }; delete n[idx]; return n; });
    setDropdownOpen((d) => { const n = { ...d }; delete n[idx]; return n; });
    if (openIdx === idx) setOpenIdx(null);
  }

  function moveStation(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= values.station_accesses.length) return;
    const next = [...values.station_accesses];
    [next[idx], next[target]] = [next[target], next[idx]];
    onChange('station_accesses', next);
    setQueries((q)      => { const n = { ...q }; [n[idx], n[target]] = [n[target], n[idx]]; return n; });
    setCandidates((c)   => { const n = { ...c }; [n[idx], n[target]] = [n[target], n[idx]]; return n; });
    setDropdownOpen((d) => { const n = { ...d }; [n[idx], n[target]] = [n[target], n[idx]]; return n; });
    setOpenIdx(null);
  }

  function handleQueryChange(idx: number, val: string) {
    const display = val.replace(/ヶ/g, 'ケ').replace(/ヵ/g, 'カ');
    setQueries((q) => ({ ...q, [idx]: display }));
    // 駅名が変わったら路線選択をリセット（末尾「駅」除去・trim・ヶ/ヵ→ケ/カ正規化）
    const normalized = val.replace(/駅$/, '').trim().replace(/ヶ/g, 'ケ').replace(/ヵ/g, 'カ');
    updateStation(idx, { station: normalized, lines: [] });
    setOpenIdx(null);
    setDropdownOpen((d) => ({ ...d, [idx]: false })); // 入力中はドロップダウンを閉じる

    clearTimeout(debounceRefs.current[idx]);
    if (val.trim().length < 1) {
      setCandidates((c) => ({ ...c, [idx]: [] }));
      return;
    }
    debounceRefs.current[idx] = setTimeout(async () => {
      try {
        const data = await searchStations(val.trim());
        setCandidates((c) => ({ ...c, [idx]: data }));
        setDropdownOpen((d) => ({ ...d, [idx]: true })); // 取得完了後に開く
      } catch {
        setCandidates((c) => ({ ...c, [idx]: [] }));
      }
    }, 300);
  }

  function selectCandidate(idx: number, candidate: StationResult) {
    setQueries((q) => ({ ...q, [idx]: candidate.station }));
    updateStation(idx, { station: candidate.station, lines: candidate.lines });
    setDropdownOpen((d) => ({ ...d, [idx]: false }));
    setOpenIdx(idx); // 路線選択UIを開く（確認・修正できるように）
  }

  async function handlePresetStation(stationName: string) {
    const nextIdx = values.station_accesses.length;
    try {
      const data = await searchStations(stationName);
      const matched = data.find((c) => c.station === stationName);
      onChange('station_accesses', [
        ...values.station_accesses,
        { station: stationName, lines: matched?.lines ?? [], walk_minutes: null },
      ]);
      if (matched) setCandidates((c) => ({ ...c, [nextIdx]: data }));
    } catch {
      onChange('station_accesses', [
        ...values.station_accesses,
        { station: stationName, lines: [], walk_minutes: null },
      ]);
    }
    setQueries((q) => ({ ...q, [nextIdx]: stationName }));
    setOpenIdx(nextIdx);
  }

  function toggleLine(idx: number, line: string) {
    const current = values.station_accesses[idx]?.lines ?? [];
    const next = current.includes(line)
      ? current.filter((l) => l !== line)
      : [...current, line];
    updateStation(idx, { lines: next });
  }

  function selectAllLines(idx: number, candidate: StationResult) {
    updateStation(idx, { lines: [...candidate.lines] });
  }

  // 表示用: 路線を「各線」or 個別列挙に変換
  function formatLines(lines: string[], allLines?: string[]): string {
    if (lines.length === 0) return '';
    if (allLines && lines.length >= allLines.length && allLines.length > 2) return '各線';
    if (lines.length > 3) return `${lines.slice(0, 2).join('、')} ほか${lines.length - 2}路線`;
    return lines.join('、');
  }

  return (
    <div
      className="space-y-8"
      onKeyDown={(e) => {
        // Esc はまずフォーム内のポップアップ（駅名候補ドロップダウン・路線選択パネル）だけを閉じる。
        // ドロワー側のグローバル Esc（変更破棄→閉じる）まで波及させない
        if (e.key !== 'Escape') return;
        const anyPopupOpen = openIdx !== null || Object.values(dropdownOpen).some(Boolean);
        if (!anyPopupOpen) return;
        e.stopPropagation();
        setOpenIdx(null);
        setDropdownOpen({});
      }}
    >

      {/* ── 基本情報（見出しはトルツメ・カード見出しが兼ねる） ── */}
      <div className="space-y-4">
        <div>
          <label className="mb-1 block text-xs text-ink/50">
            店舗名 <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={values.name}
            onChange={(e) => onChange('name', e.target.value)}
            placeholder="○○店"
            required
            autoFocus={autoFocus}
            className="form-input w-full"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs text-ink/50">業種</label>
          <div className="flex gap-5">
            {SHOP_GENRES.map((g) => (
              <label key={g.id} className="flex cursor-pointer items-center gap-1.5 text-sm">
                <input
                  type="radio"
                  name="genreId"
                  checked={values.genreId === g.id}
                  onChange={() => onChange('genreId', g.id)}
                />
                {g.name}
              </label>
            ))}
            <label className="flex cursor-pointer items-center gap-1.5 text-sm text-ink/40">
              <input
                type="radio"
                name="genreId"
                checked={values.genreId === null}
                onChange={() => onChange('genreId', null)}
              />
              未設定
            </label>
          </div>
        </div>

        {/* ── 応募受付先（業種の下・罫線+見出し） ── */}
        {!hideContactFields && (
          <div className="space-y-4 border-t border-ink/10 pt-6">
            <p className="card-title">応募受付先</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-ink/50">電話番号</label>
                <input
                  type="tel"
                  value={values.tel}
                  onChange={(e) => onChange('tel', e.target.value)}
                  placeholder="03-0000-0000"
                  className="form-input w-full"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink/50">メールアドレス（改行で複数可・先頭が主）</label>
                <NotificationEmailsInput
                  value={values.notification_email}
                  onChange={(v) => onChange('notification_email', v)}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs text-ink/50">LINE公式アカウント URL</label>
                <input
                  type="url"
                  value={values.line_direct_url}
                  onChange={(e) => onChange('line_direct_url', e.target.value)}
                  placeholder="https://line.me/R/ti/p/@xxxxxxxx"
                  className="form-input w-full"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── 所在地（見出しは基本情報と同格の card-title） ── */}
      <div className="space-y-4 border-t border-ink/10 pt-6">
        <div className="flex items-center gap-2">
          <p className="card-title">所在地</p>
          {areaDefsError && (
            <span className="text-2xs text-red-600">エリア定義の取得に失敗しました（再読み込みしてください）</span>
          )}
          {(() => {
            // 定義ロード中はスケルトン（エリアなしの誤表示を防ぎつつ、読み込み中であることを示す）
            if (!areaDefs) return values.city ? <AreaBadgeSkeleton /> : null;
            const stationNames = values.station_accesses
              .map((s) => s.station.trim())
              .filter(Boolean);
            const matched = getAreaDefsForShop(values.city, stationNames, values.address_line1, areaDefs);
            if (matched.length > 0) {
              // 判定の生結果（孫 or 子）をそのまま表示する。色・孫判定は定義（areaDefs）で解決
              return matched.map((area) => (
                <AreaBadge key={area.slug} slug={area.slug} name={area.name} areaDefs={areaDefs} omitSuffix />
              ));
            }
            if (values.city) {
              return <AreaNoneBadge />;
            }
            return null;
          })()}
        </div>

        <div>
          <label className="mb-1 block text-xs text-ink/50">郵便番号</label>
          <div className="flex items-center gap-2">
            <span className="text-sm text-ink/40">〒</span>
            <input
              type="text"
              value={values.postal_code}
              onChange={(e) => handlePostalChange(e.target.value)}
              placeholder="000-0000"
              maxLength={8}
              className="form-input w-32"
            />
            {postalLoading && <span className="text-xs text-ink/40">取得中...</span>}
            {!postalLoading && postalError && <span className="text-xs text-red-500">{postalError}</span>}
          </div>
          <p className="mt-1 text-xs text-ink/40">7桁入力で都道府県・市区町村を自動入力します（デモでは主要な番号のみ対応）</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-ink/50">都道府県</label>
            <input
              type="text"
              value={values.prefecture}
              onChange={(e) => onChange('prefecture', e.target.value)}
              placeholder="東京都"
              className="form-input w-full"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink/50">市区町村</label>
            <input
              type="text"
              value={values.city}
              onChange={(e) => onChange('city', e.target.value)}
              placeholder="渋谷区"
              className="form-input w-full"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs text-ink/50">町名・番地</label>
            <input
              type="text"
              value={values.address_line1}
              onChange={(e) => onChange('address_line1', e.target.value)}
              onBlur={(e) => onChange('address_line1', toHalfWidth(e.target.value))}
              placeholder="道玄坂1-2-3"
              className="form-input w-full"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs text-ink/50">建物名・フロア</label>
            <input
              type="text"
              value={values.address_line2}
              onChange={(e) => onChange('address_line2', e.target.value)}
              onBlur={(e) => onChange('address_line2', toHalfWidth(e.target.value))}
              placeholder="○○ビル 3F"
              className="form-input w-full"
            />
          </div>
        </div>
      </div>

      {/* ── アクセス（見出しは基本情報と同格の card-title） ── */}
      <div className="space-y-4 border-t border-ink/10 pt-6">
        <p className="card-title">アクセス</p>

        <div className="space-y-3">
          <label className="mb-1 block text-xs text-ink/50">最寄り駅・徒歩</label>

          {/* エリアプリセット */}
          <div className="space-y-2 rounded border border-ink/10 bg-ink/[0.02] p-3">
            <p className="text-2xs font-semibold uppercase tracking-wide text-ink/30">エリアから追加</p>
            <select
              value={presetSlug}
              onChange={(e) => setPresetSlug(e.target.value)}
              className="form-input w-full"
            >
              <option value="">エリアを選ぶ...</option>
              {(() => {
                if (!areaDefs) return null;
                const leafSlugs = getLeafSlugSet(areaDefs);
                return areaDefs
                  .filter((a) => a.parentSlugs.length > 0 && !leafSlugs.has(a.slug))
                  .map((a) => (
                    <option key={a.slug} value={a.slug}>{a.name}</option>
                  ));
              })()}
            </select>
            {presetSlug && areaDefs && (
              <div className="flex flex-wrap gap-1.5">
                {getAllStationNamesForArea(presetSlug, areaDefs).map((station) => {
                  const already = values.station_accesses.some((s) => s.station === station);
                  return (
                    <button
                      key={station}
                      type="button"
                      disabled={already}
                      onClick={() => void handlePresetStation(station)}
                      className={`btn-ghost text-xs ${already ? 'cursor-default opacity-40' : ''}`}
                    >
                      {station}駅
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {values.station_accesses.map((station, idx) => {
            const cands    = candidates[idx] ?? [];
            const query    = queries[idx] ?? station.station;
            const matched  = cands.find((c) => c.station === station.station);
            const isOpen   = openIdx === idx && station.station !== '';

            return (
              <div key={idx} className="space-y-2 rounded border border-ink/10 p-3">
                {/* 駅名入力 + 徒歩分数 */}
                <div className="flex items-center gap-2">
                  {values.station_accesses.length > 1 && (
                    <div className="flex shrink-0 flex-col gap-px">
                      <button
                        type="button"
                        onClick={() => moveStation(idx, -1)}
                        disabled={idx === 0}
                        className="text-3xs leading-none text-ink/25 hover:text-ink/60 disabled:opacity-20"
                        aria-label="上に移動"
                      >
                        ▲
                      </button>
                      <button
                        type="button"
                        onClick={() => moveStation(idx, 1)}
                        disabled={idx === values.station_accesses.length - 1}
                        className="text-3xs leading-none text-ink/25 hover:text-ink/60 disabled:opacity-20"
                        aria-label="下に移動"
                      >
                        ▼
                      </button>
                    </div>
                  )}
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => handleQueryChange(idx, e.target.value)}
                      placeholder="新宿駅"
                      className="form-input w-full"
                    />
                    {/* 駅名候補ドロップダウン（完全一致が見つかった場合は非表示） */}
                    {(dropdownOpen[idx] ?? false) && cands.length > 0 && !matched && (
                      <ul className="absolute z-10 mt-1 w-full rounded border border-ink/10 bg-white shadow-md">
                        {cands.map((c) => (
                          <li key={c.station}>
                            <button
                              type="button"
                              className="w-full px-3 py-2 text-left text-sm hover:bg-ink/5"
                              onClick={() => selectCandidate(idx, c)}
                            >
                              {c.station}駅
                              <span className="ml-2 text-xs text-ink/40">
                                {c.lines.length > 3
                                  ? `${c.lines.slice(0, 2).join('・')} ほか`
                                  : c.lines.join('・')}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <span className="shrink-0 text-sm text-ink/40">徒歩</span>
                  <input
                    type="number"
                    value={station.walk_minutes ?? ''}
                    onChange={(e) => updateStation(idx, { walk_minutes: e.target.value ? Number(e.target.value) : null })}
                    placeholder="5"
                    min="1"
                    max="60"
                    className="form-input w-20 text-center"
                  />
                  <span className="shrink-0 text-sm text-ink/40">分</span>
                  <button
                    type="button"
                    onClick={() => removeStation(idx)}
                    className="shrink-0 text-ink/30 hover:text-ink/70"
                    aria-label="削除"
                  >
                    ✕
                  </button>
                </div>

                {/* 路線選択（candidates でマッチ確認済み or 既存 lines がある場合のみ表示） */}
                {(matched || station.lines.length > 0) && (
                  <div>
                    {/* 選択済み路線の表示 + 選択UIトグル */}
                    <button
                      type="button"
                      className="flex w-full items-center gap-1.5 text-left text-xs"
                      onClick={() => setOpenIdx(isOpen ? null : idx)}
                    >
                      {isOpen
                        ? <ChevronDown  size={12} className="shrink-0 text-ink/40" />
                        : <ChevronRight size={12} className="shrink-0 text-ink/40" />}
                      <span className="text-ink/40">路線:</span>
                      {station.lines.length === 0 ? (
                        <span className="text-amber-500">路線を選択してください</span>
                      ) : (
                        <span className="font-medium text-ink">
                          {formatLines(station.lines, matched?.lines)}
                        </span>
                      )}
                    </button>

                    {/* 路線チェックリスト */}
                    {isOpen && matched && (
                      <div className="mt-2 rounded border border-ink/10 bg-ink/[0.02] p-2">
                        {/* 各線ボタン */}
                        <div className="mb-2 flex gap-2">
                          <button
                            type="button"
                            className="btn-ghost text-xs"
                            onClick={() => selectAllLines(idx, matched)}
                          >
                            各線すべて選択
                          </button>
                          {station.lines.length > 0 && (
                            <button
                              type="button"
                              className="btn-ghost text-xs"
                              onClick={() => updateStation(idx, { lines: [] })}
                            >
                              クリア
                            </button>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1">
                          {matched.lines.map((line) => (
                            <label key={line} className="flex cursor-pointer items-center gap-1.5 text-xs">
                              <input
                                type="checkbox"
                                checked={station.lines.includes(line)}
                                onChange={() => toggleLine(idx, line)}
                                className="rounded"
                              />
                              {line}
                            </label>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 候補にない駅（手入力）の場合 */}
                    {isOpen && !matched && (
                      <p className="mt-1 text-xs text-ink/40">
                        候補にない駅名です。路線を手動で入力する場合はそのまま保存できます。
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          <button
            type="button"
            onClick={addStation}
            className="btn-ghost text-xs"
          >
            ＋ 駅を追加
          </button>
          <p className="text-xs text-ink/40">エリアから追加すると路線が自動設定されます。個別に追加する場合は駅名を入力して候補から選択してください</p>
        </div>

        <div>
          <label className="mb-1 block text-xs text-ink/50">アクセス補足</label>
          <textarea
            value={values.access_note}
            onChange={(e) => onChange('access_note', e.target.value)}
            rows={2}
            placeholder="出口から右折、○○交差点を渡ってすぐ など"
            className="form-input w-full resize-y"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs text-ink/50">Google Maps 埋め込みURL</label>
          <input
            type="url"
            value={values.map_embed_url}
            onChange={(e) => onChange('map_embed_url', e.target.value)}
            placeholder="https://www.google.com/maps/embed?pb=..."
            className="form-input w-full"
          />
          <p className="mt-1 text-xs text-ink/40">
            Google マップ → 共有 → 地図を埋め込む → iframeのsrc属性のURLをコピー
          </p>
        </div>
      </div>

    </div>
  );
}
