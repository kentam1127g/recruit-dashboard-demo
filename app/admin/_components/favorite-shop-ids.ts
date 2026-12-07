// 閲覧スタッフのお気に入り店舗 ID の同期読み出し（★カラム・トップページのクライアント初期値用）。
// UI コンポーネントから lib/mock/store.ts を直接触らない規約のための薄いラッパー（読み取り専用。
// 書き込みは toggleShopFavoriteAction 経由）。SPA 遷移時に他ページでのトグル結果を初期値へ反映する。

import { getFavoriteShopIdList } from '@/lib/mock/store';

export function readFavoriteShopIds(): string[] {
  return getFavoriteShopIdList();
}
