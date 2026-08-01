// 架空の店舗8件（モックデータの初期値・SSOT）。
// 可変状態は lib/mock/store.ts がここから初期化する（このファイル自体は不変で保つ）。
// エリア判定（lib/constants/areas.ts）が効くよう、実在エリアの city / 最寄駅に
// マッチする現実的な住所・駅名を入れている。店名・連絡先はすべて架空。

export type MockStationAccess = {
  station: string;
  lines: string[];
  walk_minutes: number | null;
};

export type MockShop = {
  id: string;
  name: string;
  postal_code: string | null;
  prefecture: string | null;
  city: string | null;
  address_line1: string | null;
  address_line2: string | null;
  tel: string | null;
  notification_email: string | null;
  line_direct_url: string | null;
  map_embed_url: string | null;
  station_accesses: MockStationAccess[];
  access_note: string | null;
  genre_id: number | null;
  /** 作成者（MOCK_STAFF の id） */
  created_by: string;
  updated_at: string;
};

export const MOCK_SHOPS: MockShop[] = [
  {
    id: 'shop-001',
    name: 'カフェ・ブルーム 新宿店',
    postal_code: '160-0022',
    prefecture: '東京都',
    city: '新宿区',
    address_line1: '新宿3-14-8',
    address_line2: 'ブルームビル 2F',
    tel: '03-1234-5601',
    notification_email: 'shinjuku@cafe-bloom.example.com',
    line_direct_url: 'https://line.me/R/ti/p/@cafebloom-demo',
    map_embed_url: null,
    station_accesses: [
      { station: '新宿', lines: ['JR山手線', 'JR中央線', '小田急線', '京王線'], walk_minutes: 3 },
      { station: '新宿三丁目', lines: ['東京メトロ丸ノ内線', '東京メトロ副都心線'], walk_minutes: 2 },
    ],
    access_note: '東口を出て伊勢丹方面へ徒歩3分。1Fが花屋のビルです。',
    genre_id: 1,
    created_by: 'staff-001',
    updated_at: '2026-07-28T10:30:00+09:00',
  },
  {
    id: 'shop-002',
    name: 'ビストロ・ソレイユ 渋谷店',
    postal_code: '150-0043',
    prefecture: '東京都',
    city: '渋谷区',
    address_line1: '道玄坂2-6-1',
    address_line2: 'ソレイユプラザ B1F',
    tel: '03-1234-5602',
    notification_email: 'shibuya@soleil.example.com',
    line_direct_url: null,
    map_embed_url: null,
    station_accesses: [
      { station: '渋谷', lines: ['JR山手線', '東急東横線', '京王井の頭線'], walk_minutes: 5 },
    ],
    access_note: '道玄坂を上り、坂の中腹の地下1階です。',
    genre_id: 2,
    created_by: 'staff-002',
    updated_at: '2026-07-25T18:05:00+09:00',
  },
  {
    id: 'shop-003',
    name: 'バー・ルーナ 池袋店',
    postal_code: '171-0021',
    prefecture: '東京都',
    city: '豊島区',
    address_line1: '西池袋1-21-5',
    address_line2: 'ルーナビル 7F',
    tel: '03-1234-5603',
    notification_email: 'ikebukuro@bar-luna.example.com, recruit@bar-luna.example.com',
    line_direct_url: 'https://line.me/R/ti/p/@barluna-demo',
    map_embed_url: null,
    station_accesses: [
      { station: '池袋', lines: ['JR山手線', '東武東上線', '西武池袋線'], walk_minutes: 4 },
    ],
    access_note: '西口五差路の角のビル。エレベーターで7Fへ。',
    genre_id: 3,
    created_by: 'staff-001',
    updated_at: '2026-07-30T14:20:00+09:00',
  },
  {
    id: 'shop-004',
    name: 'スイーツ工房こはる 吉祥寺店',
    postal_code: '180-0004',
    prefecture: '東京都',
    city: '武蔵野市',
    address_line1: '吉祥寺本町2-4-10',
    address_line2: null,
    tel: '0422-12-3456',
    notification_email: 'kichijoji@koharu-sweets.example.com',
    line_direct_url: null,
    map_embed_url: null,
    station_accesses: [
      { station: '吉祥寺', lines: ['JR中央線', 'JR総武線', '京王井の頭線'], walk_minutes: 6 },
    ],
    access_note: '中道通りを進み、雑貨店の並びにあります。',
    genre_id: 1,
    created_by: 'staff-003',
    updated_at: '2026-07-18T09:45:00+09:00',
  },
  {
    id: 'shop-005',
    name: '雑貨ストア・モリノキ 下北沢店',
    postal_code: '155-0031',
    prefecture: '東京都',
    city: '世田谷区',
    address_line1: '北沢2-19-12',
    address_line2: 'モリノキハウス 1F',
    tel: '03-1234-5605',
    notification_email: null,
    line_direct_url: null,
    map_embed_url: null,
    station_accesses: [
      { station: '下北沢', lines: ['小田急線', '京王井の頭線'], walk_minutes: 2 },
    ],
    access_note: null,
    genre_id: 4,
    created_by: 'staff-002',
    updated_at: '2026-07-10T16:00:00+09:00',
  },
  {
    id: 'shop-006',
    name: 'カフェ・ブルーム 横浜店',
    postal_code: '220-0005',
    prefecture: '神奈川県',
    city: '横浜市西区',
    address_line1: '南幸1-5-30',
    address_line2: 'ヨコハマポートビル 3F',
    tel: '045-123-4506',
    notification_email: 'yokohama@cafe-bloom.example.com',
    line_direct_url: 'https://line.me/R/ti/p/@cafebloom-demo',
    map_embed_url: null,
    station_accesses: [
      { station: '横浜', lines: ['JR東海道線', '東急東横線', '相鉄本線'], walk_minutes: 5 },
    ],
    access_note: '西口の地下街を抜けて徒歩5分。',
    genre_id: 1,
    created_by: 'staff-001',
    updated_at: '2026-07-29T11:10:00+09:00',
  },
  {
    id: 'shop-007',
    name: 'ダイニング花みずき 大宮店',
    postal_code: '330-0846',
    prefecture: '埼玉県',
    city: 'さいたま市大宮区',
    address_line1: '大門町2-8-3',
    address_line2: 'はなみずきビル 4F',
    tel: '048-123-4507',
    notification_email: 'omiya@hanamizuki.example.com',
    line_direct_url: null,
    map_embed_url: null,
    station_accesses: [
      { station: '大宮', lines: ['JR京浜東北線', 'JR宇都宮線', '東武野田線'], walk_minutes: 3 },
    ],
    access_note: '東口を出てすぐの商店街の中ほどです。',
    genre_id: 2,
    created_by: 'staff-003',
    updated_at: '2026-07-22T20:30:00+09:00',
  },
  {
    id: 'shop-008',
    name: 'ベーカリー・アオゾラ 上野店',
    postal_code: '110-0005',
    prefecture: '東京都',
    city: '台東区',
    address_line1: '上野4-9-6',
    address_line2: null,
    tel: '03-1234-5608',
    notification_email: 'ueno@aozora-bakery.example.com',
    line_direct_url: null,
    map_embed_url: null,
    station_accesses: [
      { station: '上野', lines: ['JR山手線', '東京メトロ銀座線'], walk_minutes: 4 },
    ],
    access_note: 'アメ横入口から徒歩1分。',
    genre_id: 4,
    created_by: 'staff-002',
    updated_at: '2026-06-30T08:15:00+09:00',
  },
];
