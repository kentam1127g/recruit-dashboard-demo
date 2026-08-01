// 店舗フォームの業種ラジオ選択肢（汎用の飲食・販売系）。
// id は lib/mock/shops.ts の genre_id と一致させること。

export const SHOP_GENRES = [
  { id: 1, name: 'カフェ' },
  { id: 2, name: 'レストラン' },
  { id: 3, name: 'バー' },
  { id: 4, name: '販売店' },
] as const;
