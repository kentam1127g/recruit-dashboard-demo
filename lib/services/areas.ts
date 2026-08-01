// エリア定義サービスのモック（元は DB の areas テーブル + 60秒キャッシュ）。
// デモでは lib/constants/areas.ts の静的 AREAS を唯一の定義として返す。
// 同名 export・同シグネチャを維持し、呼び出し側の diff を最小化する。

import { AREAS, type AreaDef } from '@/lib/constants/areas';
import type { SupabaseClient } from '@/lib/supabase/server';

export type AreaRow = {
  id: number;
  slug: string;
  name: string;
  parent_id: number | null;
  city_match: string[];
  station_match: string[];
  town_match: string[];
  neighbor_ids: number[];
  sort_order: number;
  is_active: boolean;
  seo_page_enabled: boolean;
  description: string | null;
};

/** AreaDef に id を付加した型（元は DB の areas.id。デモは配列順の連番） */
export type AreaDefWithId = AreaDef & { id: number };

const AREA_DEFS_WITH_ID: AreaDefWithId[] = AREAS.map((a, i) => ({ ...a, id: i + 1 }));

const slugToId = new Map(AREA_DEFS_WITH_ID.map((a) => [a.slug, a.id]));

const AREA_ROWS: AreaRow[] = AREA_DEFS_WITH_ID.map((a, i) => ({
  id: a.id,
  slug: a.slug,
  name: a.name,
  parent_id: a.parentSlugs.length > 0 ? (slugToId.get(a.parentSlugs[0]) ?? null) : null,
  city_match: a.cityMatch,
  station_match: a.stationMatch ?? [],
  town_match: a.townMatch ?? [],
  neighbor_ids: [],
  sort_order: i,
  is_active: true,
  seo_page_enabled: false,
  description: null,
}));

export async function getCachedAreaDefs(): Promise<AreaDefWithId[]> {
  return AREA_DEFS_WITH_ID;
}

export async function getAreaDefsFromDB(_supabase: SupabaseClient): Promise<AreaDefWithId[]> {
  return AREA_DEFS_WITH_ID;
}

export async function getAllAreasFromDB(_supabase: SupabaseClient): Promise<AreaRow[]> {
  return AREA_ROWS;
}
