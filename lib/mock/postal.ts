// 郵便番号→住所の自動入力モック（元システムは外部 API を利用。デモは通信ゼロのためローカル辞書）。
// モック店舗の所在地＋主要エリアぶんだけ収録。未収録の番号は「見つかりません」扱いになる。

export type PostalResult = {
  prefecture: string;
  city: string;
  town: string;
};

const POSTAL_TABLE: Record<string, PostalResult> = {
  '1600022': { prefecture: '東京都',   city: '新宿区',           town: '新宿' },
  '1500043': { prefecture: '東京都',   city: '渋谷区',           town: '道玄坂' },
  '1710021': { prefecture: '東京都',   city: '豊島区',           town: '西池袋' },
  '1100005': { prefecture: '東京都',   city: '台東区',           town: '上野' },
  '1550031': { prefecture: '東京都',   city: '世田谷区',         town: '北沢' },
  '1530051': { prefecture: '東京都',   city: '目黒区',           town: '上目黒' },
  '1800004': { prefecture: '東京都',   city: '武蔵野市',         town: '吉祥寺本町' },
  '1010021': { prefecture: '東京都',   city: '千代田区',         town: '外神田' },
  '2200005': { prefecture: '神奈川県', city: '横浜市西区',       town: '南幸' },
  '3300846': { prefecture: '埼玉県',   city: 'さいたま市大宮区', town: '大門町' },
  '2730005': { prefecture: '千葉県',   city: '船橋市',           town: '本町' },
};

/** 7桁の郵便番号（ハイフンなし）から住所を引く。未収録は null */
export async function lookupPostalCode(digits: string): Promise<PostalResult | null> {
  return POSTAL_TABLE[digits] ?? null;
}
