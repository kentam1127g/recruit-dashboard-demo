// 店舗お気に入り（スタッフのウォッチ・★表示用）サービスのモック。
// 同名 export・同シグネチャを維持。デモは固定 Viewer 1名のため staffId は使わない。

import type { SupabaseClient } from '@/lib/supabase/server';
import { getFavoriteShopIdList } from '@/lib/mock/store';

/** 閲覧者スタッフのお気に入り店舗 ID 一覧（★表示用）。全件 Set を配る方式で統一する */
export async function getFavoriteShopIds(
  _supabase: SupabaseClient,
  _staffId: string,
): Promise<string[]> {
  return getFavoriteShopIdList();
}
