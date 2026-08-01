// エリア定義のクライアント内可変状態（/admin/areas のエリア設定タブ用）。
// lib/mock/store.ts と同じ思想: モジュールレベルの状態で SPA 遷移中は保持され、
// リロードで初期値（lib/constants/areas.ts の静的 AREAS）に戻る。
// 書き込みは app/admin/areas/actions.ts のモック actions のみが行う。
// subscribe/version でページ側が変更を購読し、マッピング確認・未割り当てアラートを
// クライアント側で再計算する（元システムでは revalidatePath が担っていた役割の代替）。

import { AREAS } from '@/lib/constants/areas';
import type { AreaRow, AreaDefWithId } from '@/lib/services/areas';

// ── 初期値（lib/services/areas.ts のモックと同じ変換・同じ id 採番） ──

const slugToInitialId = new Map(AREAS.map((a, i) => [a.slug, i + 1]));

function buildInitialRows(): AreaRow[] {
  return AREAS.map((a, i) => ({
    id: i + 1,
    slug: a.slug,
    name: a.name,
    parent_id: a.parentSlugs.length > 0 ? (slugToInitialId.get(a.parentSlugs[0]) ?? null) : null,
    city_match: [...a.cityMatch],
    station_match: [...(a.stationMatch ?? [])],
    town_match: [...(a.townMatch ?? [])],
    neighbor_ids: [],
    sort_order: i,
    is_active: true,
    seo_page_enabled: false,
    description: null,
  }));
}

let rows: AreaRow[] = buildInitialRows();
let nextId = rows.length + 1;

// ── 変更の購読（useSyncExternalStore 用） ─────────────────────────────

let version = 0;
const listeners = new Set<() => void>();

function notify() {
  version += 1;
  for (const listener of listeners) listener();
}

export function subscribeMockAreas(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getMockAreasVersion(): number {
  return version;
}

// ── 読み取り ─────────────────────────────────────────────────────────

function sorted(list: AreaRow[]): AreaRow[] {
  // 元 DB クエリと同じ order: sort_order → id（同値時も順序を安定させる）
  return [...list].sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
}

/** 全行（無効含む）。元 getAllAreasFromDB 相当 */
export function getMockAreaRows(): AreaRow[] {
  return sorted(rows).map((r) => ({ ...r }));
}

function rowToAreaDefWithId(row: AreaRow, activeRows: AreaRow[]): AreaDefWithId {
  // 元 lib/services/areas.ts の rowToAreaDefWithId と同一の変換。
  // 親が無効（activeRows に不在）の行は parentSlugs が空になり、判定ツリーから外れる
  // （= 親エリア無効化で配下ツリーの店舗が未割り当てになる、元システムと同じ挙動）
  const parent = activeRows.find((r) => r.id === row.parent_id);
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    parentSlugs: parent ? [parent.slug] : [],
    cityMatch: row.city_match,
    stationMatch: row.station_match.length > 0 ? row.station_match : undefined,
    townMatch: row.town_match.length > 0 ? row.town_match : undefined,
    seoPageEnabled: row.seo_page_enabled ?? false,
    description: row.description ?? null,
  };
}

/** 有効行のみの AreaDef（エリア判定・マッピング確認用）。元 getAreaDefsFromDB 相当 */
export function getMockAreaDefs(): AreaDefWithId[] {
  const active = sorted(rows.filter((r) => r.is_active));
  return active.map((r) => rowToAreaDefWithId(r, active));
}

// ── 書き込み（actions.ts からのみ呼ぶ） ──────────────────────────────

export function insertMockArea(input: Omit<AreaRow, 'id'>): AreaRow {
  const row: AreaRow = { ...input, id: nextId };
  nextId += 1;
  rows = [...rows, row];
  notify();
  return { ...row };
}

export function updateMockArea(id: number, patch: Partial<Omit<AreaRow, 'id'>>): AreaRow | null {
  const current = rows.find((r) => r.id === id);
  if (!current) return null;
  const next = { ...current, ...patch };
  rows = rows.map((r) => (r.id === id ? next : r));
  notify();
  return { ...next };
}
