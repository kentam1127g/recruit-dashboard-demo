'use client';

import { Fragment, useState, useTransition } from 'react';
import type { AreaRow } from '@/lib/services/areas';
import { createAreaAction, updateAreaAction, toggleAreaActiveAction } from '../actions';
import { ChevronRight, ChevronDown, ChevronsDown, ChevronsUp, MapPin, LandPlot, X } from 'lucide-react';
import { AREA_ROOT_COLOR, AREA_FALLBACK_COLOR } from '@/components/ui/area-badge';
import { ToggleSwitch } from './toggle-switch';

type Props = {
  allAreas: AreaRow[];
  /** エリア別の公開求人数（祖先合算済み） */
  jobCountById: Record<number, number>;
};

function getDepth(area: AreaRow, allAreas: AreaRow[]): number {
  if (!area.parent_id) return 0;
  const parent = allAreas.find((a) => a.id === area.parent_id);
  if (!parent) return 1;
  return 1 + getDepth(parent, allAreas);
}

// sort_order はレベル別のブロック値になり得るため、フラットに sort_order 順で並べると
// 「全親 → 全子 → 全孫」となり親子が離れて表示される。
// ツリー順（親 → その子 → その孫 → 次の親 …）に並べ替える
function toTreeOrder(areas: AreaRow[]): AreaRow[] {
  const byParent = new Map<number | null, AreaRow[]>();
  for (const a of areas) {
    const key = a.parent_id ?? null;
    const list = byParent.get(key) ?? [];
    list.push(a);
    byParent.set(key, list);
  }
  const result: AreaRow[] = [];
  const visit = (parentId: number | null) => {
    const children = [...(byParent.get(parentId) ?? [])].sort((x, y) => x.sort_order - y.sort_order);
    for (const a of children) {
      result.push(a);
      visit(a.id);
    }
  };
  visit(null);
  // 親を辿れない行（データ不整合）があっても消えないよう末尾に付ける
  if (result.length < areas.length) {
    const seen = new Set(result.map((a) => a.id));
    result.push(...areas.filter((a) => !seen.has(a.id)));
  }
  return result;
}

function AreaForm({
  area,
  allAreas,
  onDone,
}: {
  area?: AreaRow;
  allAreas: AreaRow[];
  /** updatedShops: 店舗紐づきの再計算が走った場合の更新件数（走らなければ undefined） */
  onDone: (updatedShops?: number) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [willRecalc, setWillRecalc] = useState(false);

  const parentArea = area?.parent_id ? allAreas.find((a) => a.id === area.parent_id) : null;

  // 隣接エリア（タグ + / ✕ で編集。送信は hidden input の slug カンマ区切り = 既存 action 互換）
  const [neighbors, setNeighbors] = useState<string[]>(() =>
    (area?.neighbor_ids ?? [])
      .map((id) => allAreas.find((a) => a.id === id)?.slug ?? '')
      .filter(Boolean),
  );
  // 相互設定の推奨があるときは候補ピッカーを最初から開いておく（折りたたまない）
  const [neighborPickerOpen, setNeighborPickerOpen] = useState(() =>
    !!area && allAreas.some((a) =>
      a.is_active && a.id !== area.id
      && (a.neighbor_ids ?? []).includes(area.id)      // 相手→自分は設定済み
      && !(area.neighbor_ids ?? []).includes(a.id)),   // 自分→相手は未設定
  );
  // 候補 = 同じ親を持つ兄弟エリア（有効のみ・自分と選択済みを除く）
  const neighborCandidates = area
    ? allAreas.filter((a) =>
        a.is_active && a.id !== area.id && a.parent_id === area.parent_id && !neighbors.includes(a.slug))
    : [];
  // 相互設定の推奨 = このエリアを隣接に設定している他エリア（未選択のもの）。
  // 自動では反映しない（大エリア→小エリアは出したくない等、導線として非対称にしたいケースがあるため）
  const reverseSuggestions = area
    ? allAreas.filter((a) =>
        a.is_active && a.id !== area.id && (a.neighbor_ids ?? []).includes(area.id) && !neighbors.includes(a.slug))
    : [];

  // 再計算が走る見込みか（表示用の事前判定。確定判定は action 側で行う）
  function detectRecalc(formData: FormData): boolean {
    if (!area) return true; // 新規作成は常に再計算
    const norm = (s: string) =>
      s.split(/[,、\n]+/).map((t) => t.trim()).filter(Boolean).sort().join('\n');
    const parentSlug = ((formData.get('parent_slug') as string) ?? '').trim();
    const beforeParentSlug = parentArea?.slug ?? '';
    const sortOrder = Number(formData.get('sort_order')) || 0;
    return (
      parentSlug !== beforeParentSlug ||
      sortOrder !== (area.sort_order ?? 0) ||
      norm((formData.get('city_match') as string) ?? '') !== norm((area.city_match ?? []).join('\n')) ||
      norm((formData.get('station_match') as string) ?? '') !== norm((area.station_match ?? []).join('\n')) ||
      norm((formData.get('town_match') as string) ?? '') !== norm((area.town_match ?? []).join('\n'))
    );
  }

  function handleSubmit(formData: FormData) {
    setError(null);
    setWillRecalc(detectRecalc(formData));
    startTransition(async () => {
      const result = area
        ? await updateAreaAction(area.id, formData)
        : await createAreaAction(formData);
      if (!result.success) {
        setError(result.error);
      } else {
        onDone(result.updatedShops);
      }
    });
  }

  // ── エリア区分（このエリア自身の階層）と親セレクター ──
  // 保存は id（parent_id）のため slug 変更で親子関係は壊れない（送信値の slug は action が id に解決する）
  const rootIds = new Set(allAreas.filter((a) => a.parent_id == null).map((a) => a.id));
  const initialKind: 'root' | 'child' | 'leaf' = !area?.parent_id
    ? 'root'
    : rootIds.has(area.parent_id) ? 'child' : 'leaf';
  const [areaKind, setAreaKind] = useState<'root' | 'child' | 'leaf'>(initialKind);
  const [parentSlug, setParentSlug] = useState(parentArea?.slug ?? '');

  // 自分の子孫集合（親に選ぶと循環参照になるため候補から除外する）
  const descendantIds = new Set<number>();
  if (area) {
    let frontier = [area.id];
    while (frontier.length > 0) {
      const children = allAreas.filter((a) => a.parent_id != null && frontier.includes(a.parent_id)).map((a) => a.id);
      const fresh = children.filter((id) => !descendantIds.has(id));
      fresh.forEach((id) => descendantIds.add(id));
      frontier = fresh;
    }
  }

  // 区分に応じた親候補（子エリア→親候補=ルートエリア・孫エリア→親候補=子エリア。自分自身・自分の子孫は除く）
  // 無効エリアは除くが、現在の親だけは無効でも残す（除くと編集フォームが親未選択になり保存できなくなる）
  const parentOptions = allAreas.filter((a) => {
    if (a.id === area?.id || descendantIds.has(a.id)) return false;
    if (!a.is_active && a.id !== area?.parent_id) return false;
    if (areaKind === 'child') return a.parent_id == null;
    if (areaKind === 'leaf') return a.parent_id != null && rootIds.has(a.parent_id);
    return false;
  });

  // ── マッチ値の重複チェック（入力中の警告表示。確定判定は action 側でも行い保存を拒否する） ──
  type MatchKey = 'city_match' | 'station_match' | 'town_match';
  const findDupWarnings = (key: MatchKey, raw: string): string[] =>
    raw.split(/[,、\n]+/).map((s) => s.trim()).filter(Boolean).flatMap((value) => {
      const hit = allAreas.find((a) => a.is_active && a.id !== area?.id && (a[key] ?? []).includes(value));
      return hit ? [`"${value}"（${hit.name} で使用中）`] : [];
    });
  const [matchWarnings, setMatchWarnings] = useState<Record<MatchKey, string[]>>(() => ({
    // 編集フォームを開いた時点で既存の重複も表示する
    city_match:    findDupWarnings('city_match', (area?.city_match ?? []).join('\n')),
    station_match: findDupWarnings('station_match', (area?.station_match ?? []).join('\n')),
    town_match:    findDupWarnings('town_match', (area?.town_match ?? []).join('\n')),
  }));
  function checkMatchDup(key: MatchKey, raw: string) {
    setMatchWarnings((prev) => ({ ...prev, [key]: findDupWarnings(key, raw) }));
  }

  // アイコンはテーブル行の階層表示と同じ（親=LandPlot・子=MapPin・孫=ドット）
  const KIND_OPTIONS = [
    { kind: 'root' as const,  label: '親エリア' },
    { kind: 'child' as const, label: '子エリア' },
    { kind: 'leaf' as const,  label: '孫エリア' },
  ];

  return (
    <form action={handleSubmit} className="space-y-4 rounded border border-main-200 bg-white p-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="form-label">エリア名 *</label>
          <input name="name" defaultValue={area?.name} required className="form-input w-full" />
        </div>
        <div>
          <label className="form-label">スラッグ *</label>
          <input name="slug" defaultValue={area?.slug} required className="form-input w-full" placeholder="例: shinjuku" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="form-label">エリア区分（どの階層のエリアを作るか）</label>
          <input type="hidden" name="parent_slug" value={areaKind === 'root' ? '' : parentSlug} />
          <div className="flex items-center gap-1.5">
            {KIND_OPTIONS.map(({ kind, label }) => {
              const selected = areaKind === kind;
              return (
                <button
                  key={kind}
                  type="button"
                  onClick={() => {
                    if (kind !== areaKind) {
                      setAreaKind(kind);
                      setParentSlug('');
                    }
                  }}
                  className={[
                    'inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-2xs transition-colors',
                    selected
                      ? 'border-ink bg-ink text-white'
                      : 'border-ink/15 text-ink/50 hover:border-ink/40 hover:text-ink',
                  ].join(' ')}
                >
                  {kind === 'root' && <LandPlot size={11} strokeWidth={2.5} />}
                  {kind === 'child' && <MapPin size={11} strokeWidth={2.5} />}
                  {kind === 'leaf' && (
                    <span className={`h-1.5 w-1.5 rounded-full ${selected ? 'bg-white' : 'bg-ink/50'}`} />
                  )}
                  {label}
                </button>
              );
            })}
            {/* 親セレクター（右側・root 時も高さを保つため disabled 表示） */}
            <select
              value={areaKind === 'root' ? '' : parentSlug}
              onChange={(e) => setParentSlug(e.target.value)}
              required={areaKind !== 'root'}
              disabled={areaKind === 'root'}
              className="form-input min-w-0 flex-1 disabled:bg-ink/[0.03] disabled:text-ink/30"
            >
              {areaKind === 'root' ? (
                <option value="">親なし（最上位）</option>
              ) : (
                <>
                  <option value="">— 親にする{areaKind === 'child' ? '親エリア' : '子エリア'}を選択 —</option>
                  {parentOptions.map((a) => (
                    <option key={a.id} value={a.slug}>{a.name}</option>
                  ))}
                </>
              )}
            </select>
          </div>
        </div>
        <div>
          <label className="form-label">sort_order</label>
          <input name="sort_order" type="number" defaultValue={area?.sort_order ?? 0} className="form-input w-full" />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {([
          { key: 'city_match' as const,    label: 'city_match（改行区切り）',    placeholder: '例：新宿区\n渋谷区' },
          { key: 'station_match' as const, label: 'station_match（改行区切り）', placeholder: '例：新宿\n新宿三丁目' },
          { key: 'town_match' as const,    label: 'town_match（改行区切り）',    placeholder: '例：歌舞伎町' },
        ]).map(({ key, label, placeholder }) => (
          <div key={key}>
            <label className="form-label">{label}</label>
            <textarea
              name={key}
              defaultValue={(area?.[key] ?? []).join('\n')}
              onChange={(e) => checkMatchDup(key, e.target.value)}
              className="form-input h-24 w-full font-mono text-3xs"
              placeholder={placeholder}
            />
            {matchWarnings[key].length > 0 && (
              <p className="mt-0.5 text-3xs text-red-600">
                重複: {matchWarnings[key].join(' / ')}
              </p>
            )}
          </div>
        ))}
      </div>

      <div>
        <label className="form-label">隣接エリア（公開側エリアページの近隣導線に使う想定）</label>
        <input type="hidden" name="neighbor_slugs" value={neighbors.join(',')} />
        {area ? (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              {neighbors.map((slug) => {
                const neighbor = allAreas.find((a) => a.slug === slug);
                return (
                  <span
                    key={slug}
                    className="inline-flex items-center gap-1 rounded-full border border-sub-main-200 bg-sub-main-100/60 py-0.5 pl-2.5 pr-1 text-2xs font-medium text-sub-main-400"
                  >
                    {neighbor?.name ?? slug}
                    <button
                      type="button"
                      onClick={() => setNeighbors((prev) => prev.filter((s) => s !== slug))}
                      aria-label={`${neighbor?.name ?? slug}を隣接エリアから削除`}
                      className="flex h-4 w-4 items-center justify-center rounded-full text-sub-main-400/70 hover:bg-sub-main-200 hover:text-sub-main-400"
                    >
                      <X size={10} strokeWidth={2.5} />
                    </button>
                  </span>
                );
              })}
              <button
                type="button"
                onClick={() => setNeighborPickerOpen((v) => !v)}
                className="rounded-full border border-dashed border-ink/25 px-2.5 py-0.5 text-2xs text-ink/45 hover:border-ink/50 hover:text-ink"
              >
                ＋ 追加
              </button>
            </div>
            {neighborPickerOpen && (
              <div className="mt-1.5 rounded border border-ink/10 bg-white p-2">
                {neighborCandidates.length === 0 ? (
                  <p className="text-3xs text-ink/40">追加できる同階層のエリアがありません。</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {neighborCandidates.map((candidate) => (
                      <button
                        key={candidate.id}
                        type="button"
                        onClick={() => setNeighbors((prev) => [...prev, candidate.slug])}
                        className="rounded-full border border-ink/15 px-2.5 py-0.5 text-2xs text-ink/60 hover:border-sub-main-300 hover:bg-sub-main-100/60 hover:text-sub-main-400"
                      >
                        ＋ {candidate.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            {reverseSuggestions.length > 0 && (
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 rounded border border-amber-200 bg-amber-50/60 p-2">
                <span className="text-3xs text-amber-700">💡 このエリアを隣接に設定しているエリア（相互設定の推奨）:</span>
                {reverseSuggestions.map((suggestion) => (
                  <button
                    key={suggestion.id}
                    type="button"
                    onClick={() => setNeighbors((prev) => [...prev, suggestion.slug])}
                    className="rounded-full border border-amber-300 bg-white px-2.5 py-0.5 text-2xs text-amber-700 hover:bg-amber-100"
                  >
                    ＋ {suggestion.name}
                  </button>
                ))}
              </div>
            )}
            <p className="mt-0.5 text-3xs text-ink/40">同じ階層（同じ親）のエリアから選択。紐づきは id 保存のため slug 変更で外れない</p>
          </>
        ) : (
          <p className="text-3xs text-ink/40">エリアの作成後に設定できます。</p>
        )}
      </div>

      {error && (
        <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-2xs text-red-700">{error}</p>
      )}

      {/* admin のアクションボタンは右寄せ・主アクションを右端に */}
      <div className="flex items-center justify-end gap-2">
        {isPending && willRecalc && (
          <span className="mr-auto flex items-center gap-1.5 text-2xs text-main-600">
            <span className="h-3 w-3 animate-spin rounded-full border-2 border-main-300 border-t-main-600" />
            店舗のエリア紐づきを再計算しています…
          </span>
        )}
        <button type="button" onClick={() => onDone()} className="btn">キャンセル</button>
        <button type="submit" disabled={isPending} className="btn-solid">
          {isPending ? '保存中…' : area ? '更新' : '作成'}
        </button>
      </div>
    </form>
  );
}

export function AreaSettings({ allAreas, jobCountById }: Props) {
  const [editingId, setEditingId] = useState<number | 'new' | null>(null);
  const [isPending, startTransition] = useTransition();
  const [toggleError, setToggleError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // 親・子エリア単位の2段アコーディオン（デフォルト全閉）
  const [expandedParents, setExpandedParents] = useState<Set<number>>(new Set());
  const [expandedChildren, setExpandedChildren] = useState<Set<number>>(new Set());

  function noticeOf(updatedShops?: number): string | null {
    if (updatedShops === undefined) return null;
    return updatedShops > 0
      ? `店舗のエリア紐づきを再計算しました（${updatedShops}件更新）`
      : '店舗のエリア紐づきを再計算しました（変更なし）';
  }

  function handleFormDone(updatedShops?: number) {
    setEditingId(null);
    setNotice(noticeOf(updatedShops));
  }

  function handleToggleActive(id: number, is_active: boolean) {
    setToggleError(null);
    setNotice(null);
    setTogglingId(id);
    startTransition(async () => {
      let result = await toggleAreaActiveAction(id, is_active);

      // 無効化で店舗に影響がある場合は影響件数を提示して確認を取る
      if (!result.success && 'needsConfirm' in result) {
        const ok = window.confirm(
          `このエリア（配下エリアを含む）に紐づく店舗が ${result.affectedShops} 件あります。\n` +
          '無効化すると店舗のエリア紐づきが再判定され、他エリアに該当しない店舗は未割り当てになります。\n' +
          '（再度有効化すれば自動で元に戻ります）\n\n実行しますか？',
        );
        if (!ok) {
          setTogglingId(null);
          return;
        }
        result = await toggleAreaActiveAction(id, is_active, true);
      }

      if (!result.success) {
        if (!('needsConfirm' in result)) setToggleError(result.error);
      } else {
        setNotice(noticeOf(result.updatedShops));
      }
      setTogglingId(null);
    });
  }

  const areaMap = new Map(allAreas.map((a) => [a.id, a]));
  const orderedAreas = toTreeOrder(allAreas);
  const parentIds = allAreas.filter((a) => a.parent_id == null).map((a) => a.id);

  // 最上位（地域）エリアまで parent_id を辿る（循環データでも停止する）
  function rootOf(area: AreaRow): AreaRow {
    let cur = area;
    const guard = new Set<number>();
    while (cur.parent_id != null && !guard.has(cur.id)) {
      guard.add(cur.id);
      const parent = areaMap.get(cur.parent_id);
      if (!parent) break;
      cur = parent;
    }
    return cur;
  }

  function toggleParent(id: number) {
    setExpandedParents((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  function toggleChild(id: number) {
    setExpandedChildren((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  // 各エリアの直下の子の数
  const directChildCount = new Map<number, number>();
  for (const a of allAreas) {
    if (a.parent_id != null) {
      directChildCount.set(a.parent_id, (directChildCount.get(a.parent_id) ?? 0) + 1);
    }
  }
  const childIdsWithGrandchildren = allAreas
    .filter((a) => a.parent_id != null && (directChildCount.get(a.id) ?? 0) > 0)
    .map((a) => a.id);

  const childCountOf = new Map<number, { children: number; grandchildren: number }>();
  for (const p of parentIds) {
    const children = allAreas.filter((a) => a.parent_id === p);
    const grandchildren = children.reduce((n, c) => n + (directChildCount.get(c.id) ?? 0), 0);
    childCountOf.set(p, { children: children.length, grandchildren });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-2xs text-ink/50">エリアの作成・編集・論理削除（is_active=false）。</p>
          {toggleError && <p className="mt-0.5 text-2xs text-red-600">{toggleError}</p>}
          {isPending && (
            <p className="mt-0.5 flex items-center gap-1.5 text-2xs text-main-600">
              <span className="h-3 w-3 animate-spin rounded-full border-2 border-main-300 border-t-main-600" />
              エリアを切り替え、店舗のエリア紐づきを再計算しています…
            </p>
          )}
          {!isPending && notice && <p className="mt-0.5 text-2xs text-emerald-700">{notice}</p>}
        </div>
        <div className="flex items-center gap-2">
          {(() => {
            const allExpanded =
              parentIds.every((id) => expandedParents.has(id)) &&
              childIdsWithGrandchildren.every((id) => expandedChildren.has(id));
            return (
              <button
                type="button"
                onClick={() => {
                  setExpandedParents(allExpanded ? new Set() : new Set(parentIds));
                  setExpandedChildren(allExpanded ? new Set() : new Set(childIdsWithGrandchildren));
                }}
                className="btn-ghost inline-flex items-center gap-1 text-xs"
              >
                {allExpanded ? <ChevronsUp size={12} /> : <ChevronsDown size={12} />}
                {allExpanded ? 'すべて閉じる' : 'すべて開く'}
              </button>
            );
          })()}
          <button
            type="button"
            onClick={() => setEditingId('new')}
            className="btn-solid text-xs"
          >
            ＋ エリアを追加
          </button>
        </div>
      </div>

      {editingId === 'new' && (
        <AreaForm allAreas={allAreas} onDone={handleFormDone} />
      )}

      <div className="rounded border border-ink/10 bg-white">
        <table className="w-full">
          <thead>
            <tr className="border-b border-ink/10 bg-ink/[0.02]">
              <th className="th text-left">エリア名</th>
              <th className="th text-left">slug</th>
              <th className="th text-center">求人数</th>
              <th className="th text-left">match 設定</th>
              <th className="th text-center">隣接</th>
              <th className="th text-center">sort</th>
              <th className="th text-center">状態</th>
              <th className="th" />
            </tr>
          </thead>
          <tbody>
            {orderedAreas.map((area) => {
              const depth = getDepth(area, allAreas);
              const isEditing = editingId === area.id;
              const root = rootOf(area);
              const colors = AREA_ROOT_COLOR[root.slug] ?? AREA_FALLBACK_COLOR;
              const isParent = depth === 0;
              const isExpanded = expandedParents.has(root.id);

              // 2段アコーディオン: 子は親が展開中のみ、孫はさらに直上の子が展開中のみ表示
              if (!isParent && !isExpanded) return null;
              if (depth >= 2 && !expandedChildren.has(area.parent_id!)) return null;

              const counts = isParent ? childCountOf.get(area.id) : null;
              const gcCount = directChildCount.get(area.id) ?? 0;
              const childExpanded = expandedChildren.has(area.id);

              // 開閉できる行（親・孫を持つ子）は行全体クリックでトグル
              const rowToggle = isParent
                ? () => toggleParent(area.id)
                : depth === 1 && gcCount > 0
                  ? () => toggleChild(area.id)
                  : undefined;

              return (
                <Fragment key={area.id}>
                  <tr
                    onClick={rowToggle}
                    className={`border-b border-ink/[0.06] ${!area.is_active ? 'opacity-40' : ''} ${rowToggle ? 'cursor-pointer hover:bg-ink/[0.03]' : ''}`}
                  >
                    <td className="td">
                      {isParent ? (
                        <span className="flex items-center gap-1.5">
                          {isExpanded
                            ? <ChevronDown size={12} strokeWidth={2} className="shrink-0 text-ink/40" />
                            : <ChevronRight size={12} strokeWidth={2} className="shrink-0 text-ink/40" />}
                          <LandPlot size={12} strokeWidth={2.5} className="shrink-0" style={{ color: colors.text }} />
                          <span className="text-2xs font-semibold">{area.name}</span>
                          {counts && (
                            <span className="text-3xs font-normal text-ink/40">
                              子{counts.children}・孫{counts.grandchildren}
                            </span>
                          )}
                        </span>
                      ) : depth === 1 && gcCount > 0 ? (
                        <span
                          style={{ paddingLeft: '1.25rem' }}
                          className="flex items-center gap-1.5"
                        >
                          {childExpanded
                            ? <ChevronDown size={12} strokeWidth={2} className="shrink-0 text-ink/40" />
                            : <ChevronRight size={12} strokeWidth={2} className="shrink-0 text-ink/40" />}
                          <MapPin size={10} strokeWidth={2.5} className="shrink-0" style={{ color: colors.text }} />
                          <span className="text-2xs font-medium">{area.name}</span>
                          <span className="text-3xs text-ink/40">孫{gcCount}</span>
                        </span>
                      ) : (
                        <span style={{ paddingLeft: `${depth * 1.25}rem` }} className="flex items-center gap-1.5">
                          {depth === 1 ? (
                            <>
                              <span className="w-3 shrink-0" />
                              <MapPin size={10} strokeWidth={2.5} className="shrink-0" style={{ color: colors.text }} />
                            </>
                          ) : (
                            <span
                              className="h-1.5 w-1.5 shrink-0 rounded-full"
                              style={{ backgroundColor: colors.text }}
                            />
                          )}
                          <span className="text-2xs font-medium">{area.name}</span>
                        </span>
                      )}
                    </td>
                    <td className="td">
                      <code className="rounded bg-ink/5 px-1 text-3xs text-ink/60">{area.slug}</code>
                    </td>
                    <td className="td text-center">
                      {(() => {
                        const count = jobCountById[area.id] ?? 0;
                        return <span className={`text-2xs tabular-nums ${count > 0 ? 'text-ink/70' : 'text-ink/25'}`}>{count}</span>;
                      })()}
                    </td>
                    <td className="td">
                      <div className="flex flex-wrap gap-x-2 gap-y-0.5">
                        {area.city_match.length > 0 && (
                          <span className="text-3xs text-emerald-700">CY×{area.city_match.length}</span>
                        )}
                        {area.station_match.length > 0 && (
                          <span className="text-3xs text-sky-600">ST×{area.station_match.length}</span>
                        )}
                        {area.town_match.length > 0 && (
                          <span className="text-3xs text-red-600">TW×{area.town_match.length}</span>
                        )}
                        {area.city_match.length === 0 && area.station_match.length === 0 && area.town_match.length === 0 && (
                          <span className="text-3xs text-ink/20">—</span>
                        )}
                      </div>
                    </td>
                    <td className="td text-center">
                      {area.neighbor_ids.length > 0 ? (
                        <span className="text-3xs text-ink/50">{area.neighbor_ids.length}</span>
                      ) : (
                        <span className="text-3xs text-ink/20">—</span>
                      )}
                    </td>
                    <td className="td text-center">
                      <span className="text-3xs tabular-nums text-ink/40">{area.sort_order}</span>
                    </td>
                    <td className="td text-center" onClick={(e) => e.stopPropagation()}>
                      <ToggleSwitch
                        checked={area.is_active}
                        loading={isPending && togglingId === area.id}
                        disabled={isPending && togglingId !== area.id}
                        onChange={() => handleToggleActive(area.id, !area.is_active)}
                        aria-label={`${area.name}を${area.is_active ? '無効化' : '有効化'}`}
                      />
                    </td>
                    <td className="td text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingId(isEditing ? null : area.id);
                        }}
                        className="text-2xs text-ink/40 hover:text-ink"
                      >
                        {isEditing ? '閉じる' : '編集'}
                      </button>
                    </td>
                  </tr>
                  {isEditing && (
                    <tr className="border-b border-main-100">
                      <td colSpan={8} className="px-4 py-3">
                        <AreaForm
                          area={area}
                          allAreas={allAreas}
                          onDone={handleFormDone}
                        />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
        {allAreas.length === 0 && (
          <p className="px-4 py-8 text-center text-2xs text-ink/30">エリアがありません</p>
        )}
      </div>
    </div>
  );
}
