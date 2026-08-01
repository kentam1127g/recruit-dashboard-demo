// エリア管理のモック actions（元は 'use server' の Server Actions）。
// 規約（DEMO-DESIGN.md）: 同パス・同名 export・'use server' なし・sleep() で疑似レイテンシ。
// 書き込みは lib/mock/areas-store.ts（クライアント内の可変状態）に対して行い、
// 変更はストアの subscribe 経由でページ全体（マッピング確認・未割り当てアラート）に反映される。
// 元システムの DB 書き込み・revalidatePath・SEO ページ連動（駅/路線 SEO）は持ち込まない。

import { sleep } from '@/lib/mock/latency';
import { listShops } from '@/lib/mock/store';
import { resolveShopAreaMatch } from '@/lib/constants/areas';
import {
  getMockAreaDefs,
  getMockAreaRows,
  insertMockArea,
  updateMockArea,
} from '@/lib/mock/areas-store';
import type { AreaRow } from '@/lib/services/areas';

/** updatedShops: 店舗のエリア紐づき再計算で紐づき先が変わった店舗数 */
export type AreaActionResult =
  | { success: true; updatedShops?: number }
  | { success: false; error: string };

/** needsConfirm: 無効化の影響店舗数を提示してクライアント側で確認を取るためのレスポンス */
export type AreaToggleResult =
  | AreaActionResult
  | { success: false; needsConfirm: true; affectedShops: number };

function parseStrings(raw: string | null): string[] {
  if (!raw) return [];
  // 同一欄内の重複値は静かに二重登録される（CY×2 など表示件数が実態と乖離する）ため dedupe する
  return [...new Set(raw.split(/[,、\n]+/).map((s) => s.trim()).filter(Boolean))];
}

/** slug → id 解決。空文字は親なし（null）、未存在は 'not_found' */
function resolveParentId(parentSlug: string): number | null | 'not_found' {
  if (!parentSlug) return null;
  const hit = getMockAreaRows().find((r) => r.slug === parentSlug);
  return hit ? hit.id : 'not_found';
}

function resolveNeighborIds(slugs: string[]): number[] {
  if (slugs.length === 0) return [];
  const rows = getMockAreaRows();
  return slugs
    .map((slug) => rows.find((r) => r.slug === slug)?.id)
    .filter((id): id is number => id != null);
}

/**
 * city/station/town のマッチ値が他の有効エリアと重複していないかを検査する。
 * 同じ値が複数エリアにあると店舗の振り分け先が不定になるため、保存自体を拒否する。
 */
function findMatchRuleConflicts(
  excludeId: number | null,
  rules: { city_match: string[]; station_match: string[]; town_match: string[] },
): string[] {
  const rows = getMockAreaRows().filter((r) => r.is_active);
  const conflicts: string[] = [];
  for (const key of ['city_match', 'station_match', 'town_match'] as const) {
    for (const value of rules[key]) {
      const hit = rows.find((r) => r.id !== excludeId && (r[key] ?? []).includes(value));
      if (hit) conflicts.push(`${key} "${value}"（${hit.name} で使用中）`);
    }
  }
  return conflicts;
}

/** 全店舗の現時点のエリア判定結果（shopId → 判定 slug or null）。再計算件数の算出に使う */
function snapshotShopAssignments(): Map<string, string | null> {
  const areaDefs = getMockAreaDefs();
  const map = new Map<string, string | null>();
  for (const shop of listShops()) {
    const stations = shop.station_accesses.map((a) => a.station.trim()).filter(Boolean);
    const match = resolveShopAreaMatch(
      (shop.city ?? '').trim(),
      stations,
      (shop.address_line1 ?? '').trim(),
      areaDefs,
    );
    map.set(shop.id, match?.slug ?? null);
  }
  return map;
}

/** 変更前スナップショットと比較し、紐づき先が変わった店舗数を返す（元 recalcAllShopAreaIds 相当） */
function countChangedShops(before: Map<string, string | null>): number {
  const after = snapshotShopAssignments();
  let changed = 0;
  for (const [shopId, slug] of after) {
    if (before.get(shopId) !== slug) changed += 1;
  }
  return changed;
}

const normRules = (arr: string[]) => [...arr].sort().join('\n');

export async function createAreaAction(formData: FormData): Promise<AreaActionResult> {
  await sleep();

  const slug = ((formData.get('slug') as string) ?? '').trim();
  const name = ((formData.get('name') as string) ?? '').trim();
  if (!slug || !name) return { success: false, error: 'エリア名とスラッグは必須です。' };
  if (getMockAreaRows().some((r) => r.slug === slug)) {
    return { success: false, error: `スラッグ "${slug}" は既に使われています。` };
  }

  const parentSlug = ((formData.get('parent_slug') as string) ?? '').trim();
  const parent_id = resolveParentId(parentSlug);
  if (parent_id === 'not_found') return { success: false, error: `親エリア "${parentSlug}" が見つかりません。` };

  const rules = {
    city_match: parseStrings(formData.get('city_match') as string),
    station_match: parseStrings(formData.get('station_match') as string),
    town_match: parseStrings(formData.get('town_match') as string),
  };
  const conflicts = findMatchRuleConflicts(null, rules);
  if (conflicts.length > 0) {
    return { success: false, error: `判定値が他エリアと重複しています: ${conflicts.join(' / ')}` };
  }

  const neighbor_ids = resolveNeighborIds(parseStrings(formData.get('neighbor_slugs') as string));

  const before = snapshotShopAssignments();
  insertMockArea({
    slug,
    name,
    parent_id,
    ...rules,
    neighbor_ids,
    sort_order: Number(formData.get('sort_order')) || 0,
    is_active: true,
    seo_page_enabled: false,
    description: null,
  });

  // 新規エリアは葉ノード構成を変え得る（親だった葉が中間ノード化する等）ため常に再計算
  return { success: true, updatedShops: countChangedShops(before) };
}

export async function updateAreaAction(id: number, formData: FormData): Promise<AreaActionResult> {
  await sleep();

  const rows = getMockAreaRows();
  const area = rows.find((r) => r.id === id);
  if (!area) return { success: false, error: '対象のエリアが見つかりません。' };

  const slug = ((formData.get('slug') as string) ?? '').trim();
  const name = ((formData.get('name') as string) ?? '').trim();
  if (!slug || !name) return { success: false, error: 'エリア名とスラッグは必須です。' };
  if (rows.some((r) => r.id !== id && r.slug === slug)) {
    return { success: false, error: `スラッグ "${slug}" は既に使われています。` };
  }

  const parentSlug = ((formData.get('parent_slug') as string) ?? '').trim();
  const parent_id = resolveParentId(parentSlug);
  if (parent_id === 'not_found') return { success: false, error: `親エリア "${parentSlug}" が見つかりません。` };

  // 循環参照ガード: 自分自身・自分の子孫を親にはできない（入ると階層計算が無限再帰になる）
  if (parent_id != null) {
    if (parent_id === id) return { success: false, error: '自分自身を親にはできません。' };
    const childrenOf = new Map<number, number[]>();
    for (const r of rows) {
      if (r.parent_id == null) continue;
      const list = childrenOf.get(r.parent_id) ?? [];
      list.push(r.id);
      childrenOf.set(r.parent_id, list);
    }
    const stack = [id];
    while (stack.length > 0) {
      const cur = stack.pop()!;
      for (const childId of childrenOf.get(cur) ?? []) {
        if (childId === parent_id) {
          return { success: false, error: '自分の配下のエリアを親にはできません（循環参照になります）。' };
        }
        stack.push(childId);
      }
    }
  }

  const city_match = parseStrings(formData.get('city_match') as string);
  const station_match = parseStrings(formData.get('station_match') as string);
  const town_match = parseStrings(formData.get('town_match') as string);

  const conflicts = findMatchRuleConflicts(id, { city_match, station_match, town_match });
  if (conflicts.length > 0) {
    return { success: false, error: `判定値が他エリアと重複しています: ${conflicts.join(' / ')}` };
  }

  const neighbor_ids = resolveNeighborIds(parseStrings(formData.get('neighbor_slugs') as string));
  const sort_order = Number(formData.get('sort_order')) || 0;

  const before = snapshotShopAssignments();
  updateMockArea(id, { slug, name, parent_id, city_match, station_match, town_match, neighbor_ids, sort_order });

  // マッチルール・親（葉ノード構成に影響）・sort_order（同一値が複数エリアにある場合の
  // 勝敗順に影響）が変わったときだけ店舗の紐づき再計算を報告する
  const rulesChanged =
    area.parent_id !== parent_id ||
    area.sort_order !== sort_order ||
    normRules(area.city_match ?? []) !== normRules(city_match) ||
    normRules(area.station_match ?? []) !== normRules(station_match) ||
    normRules(area.town_match ?? []) !== normRules(town_match);

  if (!rulesChanged) return { success: true };
  return { success: true, updatedShops: countChangedShops(before) };
}

/** 配下ツリー（自身含む）の id 集合を返す */
function collectSubtreeIds(rows: AreaRow[], rootId: number): Set<number> {
  const subtreeIds = new Set<number>([rootId]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const r of rows) {
      if (r.parent_id != null && subtreeIds.has(r.parent_id) && !subtreeIds.has(r.id)) {
        subtreeIds.add(r.id);
        grew = true;
      }
    }
  }
  return subtreeIds;
}

export async function toggleAreaActiveAction(
  id: number,
  is_active: boolean,
  confirmed = false,
): Promise<AreaToggleResult> {
  await sleep();

  const rows = getMockAreaRows();
  const area = rows.find((r) => r.id === id);
  if (!area) return { success: false, error: '対象のエリアが見つかりません。' };

  // 無効化は配下ツリー（自身含む）に紐づく店舗が再判定され未割り当て化があり得るため、
  // 影響件数を返してクライアント側で確認ダイアログを挟む（confirmed=true で実行）
  if (!is_active && !confirmed) {
    const subtreeSlugs = new Set(
      rows.filter((r) => collectSubtreeIds(rows, id).has(r.id)).map((r) => r.slug),
    );
    const assignments = snapshotShopAssignments();
    const count = [...assignments.values()].filter((slug) => slug != null && subtreeSlugs.has(slug)).length;
    if (count > 0) {
      return { success: false, needsConfirm: true, affectedShops: count };
    }
  }

  // 再有効化は保存時の重複チェックを通らない経路のため、ここで検査する
  // （無効エリアに残った判定値が有効エリアと衝突したまま復活するのを防ぐ）
  if (is_active) {
    const conflicts = findMatchRuleConflicts(id, {
      city_match: area.city_match ?? [],
      station_match: area.station_match ?? [],
      town_match: area.town_match ?? [],
    });
    if (conflicts.length > 0) {
      return { success: false, error: `判定値が他エリアと重複しているため有効化できません: ${conflicts.join(' / ')}` };
    }
  }

  const before = snapshotShopAssignments();
  updateMockArea(id, { is_active });

  // 有効/無効の切替は判定対象のエリア集合を変えるため常に再計算。
  // 注: 親・中間エリアの無効化は配下エリアが葉集合から外れ、配下ツリーの店舗が一括で
  // 未割り当てになる（再有効化すれば復元される・決定的な判定のため）
  return { success: true, updatedShops: countChangedShops(before) };
}
