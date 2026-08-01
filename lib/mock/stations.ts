// 駅名サジェスト用のモック駅データ（元システムの /api/stations Route Handler の代替）。
// 静的エクスポートのため API Route は使えず、クライアント内のローカル検索で完結させる。
// 実在の駅名・路線名は「エリア概念のデモ」として使用してよい（DEMO-DESIGN.md）。

export type StationResult = {
  station: string;  // 例: "新宿"（末尾"駅"なし正規化名）
  lines: string[];  // 例: ["JR山手線", "小田急線"]
  prefecture: string;
};

const STATIONS: StationResult[] = [
  { station: '新宿',     lines: ['JR山手線', 'JR中央線', 'JR埼京線', '小田急線', '京王線', '東京メトロ丸ノ内線', '都営新宿線', '都営大江戸線'], prefecture: '東京都' },
  { station: '新宿三丁目', lines: ['東京メトロ丸ノ内線', '東京メトロ副都心線', '都営新宿線'], prefecture: '東京都' },
  { station: '西新宿',   lines: ['東京メトロ丸ノ内線'], prefecture: '東京都' },
  { station: '高田馬場', lines: ['JR山手線', '西武新宿線', '東京メトロ東西線'], prefecture: '東京都' },
  { station: '新大久保', lines: ['JR山手線'], prefecture: '東京都' },
  { station: '渋谷',     lines: ['JR山手線', 'JR埼京線', '東急東横線', '東急田園都市線', '京王井の頭線', '東京メトロ銀座線', '東京メトロ半蔵門線', '東京メトロ副都心線'], prefecture: '東京都' },
  { station: '恵比寿',   lines: ['JR山手線', 'JR埼京線', '東京メトロ日比谷線'], prefecture: '東京都' },
  { station: '目黒',     lines: ['JR山手線', '東急目黒線', '東京メトロ南北線', '都営三田線'], prefecture: '東京都' },
  { station: '池袋',     lines: ['JR山手線', 'JR埼京線', '東武東上線', '西武池袋線', '東京メトロ丸ノ内線', '東京メトロ有楽町線', '東京メトロ副都心線'], prefecture: '東京都' },
  { station: '上野',     lines: ['JR山手線', 'JR京浜東北線', '東京メトロ銀座線', '東京メトロ日比谷線'], prefecture: '東京都' },
  { station: '浅草',     lines: ['東京メトロ銀座線', '都営浅草線', '東武スカイツリーライン'], prefecture: '東京都' },
  { station: '秋葉原',   lines: ['JR山手線', 'JR京浜東北線', 'JR総武線', '東京メトロ日比谷線', 'つくばエクスプレス'], prefecture: '東京都' },
  { station: '神田',     lines: ['JR山手線', 'JR京浜東北線', 'JR中央線', '東京メトロ銀座線'], prefecture: '東京都' },
  { station: '銀座',     lines: ['東京メトロ銀座線', '東京メトロ丸ノ内線', '東京メトロ日比谷線'], prefecture: '東京都' },
  { station: '新橋',     lines: ['JR山手線', 'JR京浜東北線', 'JR東海道線', '東京メトロ銀座線', '都営浅草線', 'ゆりかもめ'], prefecture: '東京都' },
  { station: '六本木',   lines: ['東京メトロ日比谷線', '都営大江戸線'], prefecture: '東京都' },
  { station: '赤坂',     lines: ['東京メトロ千代田線'], prefecture: '東京都' },
  { station: '品川',     lines: ['JR山手線', 'JR京浜東北線', 'JR東海道線', '京急本線'], prefecture: '東京都' },
  { station: '五反田',   lines: ['JR山手線', '東急池上線', '都営浅草線'], prefecture: '東京都' },
  { station: '大井町',   lines: ['JR京浜東北線', '東急大井町線', 'りんかい線'], prefecture: '東京都' },
  { station: '蒲田',     lines: ['JR京浜東北線', '東急池上線', '東急多摩川線'], prefecture: '東京都' },
  { station: '大森',     lines: ['JR京浜東北線'], prefecture: '東京都' },
  { station: '中野',     lines: ['JR中央線', 'JR総武線', '東京メトロ東西線'], prefecture: '東京都' },
  { station: '高円寺',   lines: ['JR中央線', 'JR総武線'], prefecture: '東京都' },
  { station: '阿佐ケ谷', lines: ['JR中央線', 'JR総武線'], prefecture: '東京都' },
  { station: '荻窪',     lines: ['JR中央線', 'JR総武線', '東京メトロ丸ノ内線'], prefecture: '東京都' },
  { station: '三軒茶屋', lines: ['東急田園都市線', '東急世田谷線'], prefecture: '東京都' },
  { station: '下北沢',   lines: ['小田急線', '京王井の頭線'], prefecture: '東京都' },
  { station: '中目黒',   lines: ['東急東横線', '東京メトロ日比谷線'], prefecture: '東京都' },
  { station: '自由が丘', lines: ['東急東横線', '東急大井町線'], prefecture: '東京都' },
  { station: '練馬',     lines: ['西武池袋線', '西武豊島線', '都営大江戸線'], prefecture: '東京都' },
  { station: '大山',     lines: ['東武東上線'], prefecture: '東京都' },
  { station: '赤羽',     lines: ['JR京浜東北線', 'JR埼京線', 'JR宇都宮線', 'JR高崎線'], prefecture: '東京都' },
  { station: '王子',     lines: ['JR京浜東北線', '東京メトロ南北線', '都電荒川線'], prefecture: '東京都' },
  { station: '巣鴨',     lines: ['JR山手線', '都営三田線'], prefecture: '東京都' },
  { station: '大塚',     lines: ['JR山手線', '都電荒川線'], prefecture: '東京都' },
  { station: '日暮里',   lines: ['JR山手線', 'JR京浜東北線', 'JR常磐線', '京成本線', '日暮里・舎人ライナー'], prefecture: '東京都' },
  { station: '北千住',   lines: ['JR常磐線', '東京メトロ日比谷線', '東京メトロ千代田線', '東武スカイツリーライン', 'つくばエクスプレス'], prefecture: '東京都' },
  { station: '錦糸町',   lines: ['JR総武線', '東京メトロ半蔵門線'], prefecture: '東京都' },
  { station: '吉祥寺',   lines: ['JR中央線', 'JR総武線', '京王井の頭線'], prefecture: '東京都' },
  { station: '三鷹',     lines: ['JR中央線', 'JR総武線'], prefecture: '東京都' },
  { station: '立川',     lines: ['JR中央線', 'JR南武線', 'JR青梅線', '多摩モノレール'], prefecture: '東京都' },
  { station: '八王子',   lines: ['JR中央線', 'JR横浜線', 'JR八高線'], prefecture: '東京都' },
  { station: '町田',     lines: ['JR横浜線', '小田急線'], prefecture: '東京都' },
  { station: '横浜',     lines: ['JR東海道線', 'JR京浜東北線', 'JR横浜線', '東急東横線', '京急本線', 'みなとみらい線', '相鉄本線', '横浜市営地下鉄ブルーライン'], prefecture: '神奈川県' },
  { station: '関内',     lines: ['JR根岸線', '横浜市営地下鉄ブルーライン'], prefecture: '神奈川県' },
  { station: '桜木町',   lines: ['JR根岸線', '横浜市営地下鉄ブルーライン'], prefecture: '神奈川県' },
  { station: '川崎',     lines: ['JR東海道線', 'JR京浜東北線', 'JR南武線'], prefecture: '神奈川県' },
  { station: '武蔵小杉', lines: ['JR横須賀線', 'JR南武線', '東急東横線', '東急目黒線'], prefecture: '神奈川県' },
  { station: '藤沢',     lines: ['JR東海道線', '小田急江ノ島線', '江ノ島電鉄線'], prefecture: '神奈川県' },
  { station: '大宮',     lines: ['JR京浜東北線', 'JR埼京線', 'JR宇都宮線', 'JR高崎線', '東武野田線', 'ニューシャトル'], prefecture: '埼玉県' },
  { station: '浦和',     lines: ['JR京浜東北線', 'JR宇都宮線', 'JR高崎線'], prefecture: '埼玉県' },
  { station: '川口',     lines: ['JR京浜東北線'], prefecture: '埼玉県' },
  { station: '川越',     lines: ['JR川越線', '東武東上線'], prefecture: '埼玉県' },
  { station: '所沢',     lines: ['西武池袋線', '西武新宿線'], prefecture: '埼玉県' },
  { station: '千葉',     lines: ['JR総武線', 'JR外房線', 'JR内房線', '千葉都市モノレール'], prefecture: '千葉県' },
  { station: '船橋',     lines: ['JR総武線', '東武野田線', '京成本線'], prefecture: '千葉県' },
  { station: '柏',       lines: ['JR常磐線', '東武野田線'], prefecture: '千葉県' },
  { station: '松戸',     lines: ['JR常磐線', '新京成線'], prefecture: '千葉県' },
  { station: '市川',     lines: ['JR総武線'], prefecture: '千葉県' },
  { station: '本八幡',   lines: ['JR総武線', '都営新宿線', '京成本線'], prefecture: '千葉県' },
];

/**
 * 駅名の部分一致検索（元 API Route の検索仕様を踏襲: 末尾「駅」除去・ヶ/ヵ↔ケ/カ両方向マッチ・最大10件）。
 * デモでは通信なしの同期ロジックだが、呼び出し側の互換のため Promise で返す。
 */
export async function searchStations(q: string): Promise<StationResult[]> {
  const trimmed = q.trim();
  if (trimmed.length < 1) return [];

  const base = trimmed.replace(/駅$/, '');
  const normalized  = base.toLowerCase();
  const normalizedK = base.replace(/ヶ/g, 'ケ').replace(/ヵ/g, 'カ').toLowerCase();
  const normalizedS = base.replace(/ケ/g, 'ヶ').replace(/カ/g, 'ヵ').toLowerCase();

  return STATIONS
    .filter((entry) => {
      const s = entry.station.toLowerCase();
      return s.includes(normalized) || s.includes(normalizedK) || s.includes(normalizedS);
    })
    .slice(0, 10)
    .map((entry) => ({ ...entry, lines: [...entry.lines] }));
}
