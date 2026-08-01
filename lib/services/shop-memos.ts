// 店舗の運営メモ（追記式）サービスのモック。同名 export・同シグネチャを維持する。

import type { SupabaseClient } from '@/lib/supabase/server';
import { getShopMemoList } from '@/lib/mock/store';

export type ShopMemo = {
  id: string;
  content: string;
  createdBy: string | null;
  createdByName: string | null;
  createdAt: string;
};

export async function getShopMemos(
  _supabase: SupabaseClient,
  shopId: string,
): Promise<ShopMemo[]> {
  return getShopMemoList(shopId);
}
