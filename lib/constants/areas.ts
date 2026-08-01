export type AreaDef = {
  slug: string;
  name: string;
  // 単一親前提（ひ孫・複数エリア判定は作らない方針）。parentSlugs[0] のみ使う
  parentSlugs: string[];
  cityMatch: string[];
  // shops.station_accesses[].station（"駅"なし正規化名）との完全一致で判定する
  stationMatch?: string[];
  // shops.address_line1 の startsWith で判定する（stationMatch より優先）
  townMatch?: string[];
  // 葉ノード（孫エリア）の SEO ページ公開フラグ（DB 管理・admin の SEO ページタブで切替）。
  // 親・子エリアは常にページあり（このフラグは未使用）。静的 AREAS では未定義（= false 扱い）
  seoPageEnabled?: boolean;
  // SEO ページの紹介文（DB 管理・見出し下表示+meta description 先頭155字流用）。null/未定義=定型文
  description?: string | null;
  // 隣接エリア（DB の neighbor_ids を slug 解決したもの）。エリアページの「近隣エリアはいかがですか？」に使う
  neighborSlugs?: string[];
};

// parentSlugs が空配列 = 親エリア（/area/ 一覧に表示）
// parentSlugs あり = 子エリア（親エリアページに子リンクとして表示）
// 葉ノード（子を持たない = 孫エリア）= ページなし。エリア管理画面のみで確認
export const AREAS: AreaDef[] = [
  // ── 親エリア ──────────────────────────────────────────────────────
  {
    slug: 'tokyo-23',
    name: '東京23区',
    parentSlugs: [],
    // 各区は孫エリアの cityMatch に設定済みのため空。getAllCitiesForArea で孫から集計される
    cityMatch: [],
  },
  {
    slug: 'tokyo-west',
    name: '西東京',
    parentSlugs: [],
    // 孫エリアがカバーする市（武蔵野市・立川市・八王子市・町田市）は孫側に移譲済み。
    // ここには孫エリア未整備の市のみ残す（親ページの catch-all。判定には使われない）
    cityMatch: [
      '三鷹市', '府中市', '調布市', '小金井市', '国分寺市', '国立市',
      '日野市', '多摩市', '稲城市', '青梅市', '昭島市', '狛江市',
    ],
  },
  {
    slug: 'kanagawa',
    name: '神奈川',
    parentSlugs: [],
    cityMatch: [],
  },
  {
    slug: 'saitama',
    name: '埼玉',
    parentSlugs: [],
    cityMatch: [],
  },
  {
    slug: 'chiba',
    name: '千葉',
    parentSlugs: [],
    cityMatch: [],
  },

  // ── 東京23区 子エリア（25エリア）──────────────────────────────────
  // stationMatch は持たず、孫エリアが判定を担当する
  { slug: 'nerima',     name: '練馬エリア',   parentSlugs: ['tokyo-23'], cityMatch: [] },
  { slug: 'itabashi',   name: '板橋エリア',   parentSlugs: ['tokyo-23'], cityMatch: [] },
  { slug: 'akabane',    name: '赤羽エリア',   parentSlugs: ['tokyo-23'], cityMatch: [] },
  { slug: 'nippori',    name: '日暮里エリア', parentSlugs: ['tokyo-23'], cityMatch: [] },
  { slug: 'kita-senju', name: '北千住エリア', parentSlugs: ['tokyo-23'], cityMatch: [] },
  { slug: 'koenji',     name: '高円寺エリア', parentSlugs: ['tokyo-23'], cityMatch: [] },
  { slug: 'nakano',     name: '中野エリア',   parentSlugs: ['tokyo-23'], cityMatch: [] },
  { slug: 'ikebukuro',  name: '池袋エリア',   parentSlugs: ['tokyo-23'], cityMatch: [] },
  { slug: 'sugamo',     name: '巣鴨エリア',   parentSlugs: ['tokyo-23'], cityMatch: [] },
  { slug: 'ueno',       name: '上野エリア',   parentSlugs: ['tokyo-23'], cityMatch: [] },
  { slug: 'shinjuku',   name: '新宿エリア',   parentSlugs: ['tokyo-23'], cityMatch: ['新宿区'], stationMatch: ['新宿'] },
  { slug: 'kabukicho',  name: '歌舞伎町エリア', parentSlugs: ['tokyo-23'], cityMatch: [] },
  { slug: 'akihabara',  name: '秋葉原エリア', parentSlugs: ['tokyo-23'], cityMatch: [] },
  { slug: 'kanda',      name: '神田エリア',   parentSlugs: ['tokyo-23'], cityMatch: [] },
  { slug: 'kinshicho',  name: '錦糸町エリア', parentSlugs: ['tokyo-23'], cityMatch: [] },
  { slug: 'koiwa',      name: '小岩エリア',   parentSlugs: ['tokyo-23'], cityMatch: [] },
  { slug: 'setagaya',   name: '世田谷エリア', parentSlugs: ['tokyo-23'], cityMatch: [] },
  { slug: 'nakameguro', name: '中目黒エリア', parentSlugs: ['tokyo-23'], cityMatch: [] },
  { slug: 'shibuya',    name: '渋谷エリア',   parentSlugs: ['tokyo-23'], cityMatch: [] },
  { slug: 'ebisu',      name: '恵比寿エリア', parentSlugs: ['tokyo-23'], cityMatch: [] },
  { slug: 'minatoku',   name: '港区エリア',   parentSlugs: ['tokyo-23'], cityMatch: [] },
  { slug: 'gotanda',    name: '五反田エリア', parentSlugs: ['tokyo-23'], cityMatch: [] },
  { slug: 'kamata',     name: '蒲田エリア',   parentSlugs: ['tokyo-23'], cityMatch: [] },
  { slug: 'shinbashi',  name: '新橋エリア',   parentSlugs: ['tokyo-23'], cityMatch: [] },
  { slug: 'kasai',      name: '葛西エリア',   parentSlugs: ['tokyo-23'], cityMatch: [] },

  // ── 孫エリア（東京23区）─ ページなし。エリア管理画面のみ ─────────
  // stationMatch/townMatch/cityMatch で店舗・求人を振り分ける（葉ノード）
  // cityMatch はエリア内で1孫のみに設定する（フォールバック受け皿）

  // 練馬エリア（練馬区 → nerima-sub が受け皿）
  { slug: 'nerima-sub', name: '練馬', parentSlugs: ['nerima'], cityMatch: ['練馬区'], stationMatch: ['練馬'] },

  // 板橋エリア（板橋区 → oyama が受け皿）
  { slug: 'oyama',          name: '大山',   parentSlugs: ['itabashi'], cityMatch: ['板橋区'], stationMatch: ['大山'] },
  { slug: 'itabashi-sub',   name: '板橋',   parentSlugs: ['itabashi'], cityMatch: [],         stationMatch: ['板橋'] },
  { slug: 'narimasu',       name: '成増',   parentSlugs: ['itabashi'], cityMatch: [],         stationMatch: ['成増'] },
  { slug: 'shimo-akatsuka', name: '下赤塚', parentSlugs: ['itabashi'], cityMatch: [],         stationMatch: ['下赤塚'] },

  // 赤羽エリア（北区 → akabane-sub が受け皿）
  { slug: 'akabane-sub',  name: '赤羽',   parentSlugs: ['akabane'], cityMatch: ['北区'], stationMatch: ['赤羽'] },
  { slug: 'oji',          name: '王子',   parentSlugs: ['akabane'], cityMatch: [],       stationMatch: ['王子'] },
  { slug: 'higashi-jujo', name: '東十条', parentSlugs: ['akabane'], cityMatch: [],       stationMatch: ['東十条'] },

  // 日暮里エリア（荒川区 → nippori-sub が受け皿）
  { slug: 'nippori-sub',  name: '日暮里', parentSlugs: ['nippori'], cityMatch: ['荒川区'], stationMatch: ['日暮里'] },
  { slug: 'nishi-nippori', name: '西日暮里', parentSlugs: ['nippori'], cityMatch: [],     stationMatch: ['西日暮里'] },
  { slug: 'komagome',     name: '駒込',   parentSlugs: ['nippori'], cityMatch: [],         stationMatch: ['駒込'] },

  // 北千住エリア（足立区 → kita-senju-sub、葛飾区 → kameari が受け皿）
  { slug: 'kita-senju-sub', name: '北千住', parentSlugs: ['kita-senju'], cityMatch: ['足立区'], stationMatch: ['北千住'] },
  { slug: 'kameari',        name: '亀有',   parentSlugs: ['kita-senju'], cityMatch: ['葛飾区'], stationMatch: ['亀有'] },
  { slug: 'ayase',          name: '綾瀬',   parentSlugs: ['kita-senju'], cityMatch: [],          stationMatch: ['綾瀬'] },
  { slug: 'kanamachi',      name: '金町',   parentSlugs: ['kita-senju'], cityMatch: [],          stationMatch: ['金町'] },

  // 高円寺エリア（杉並区 → koenji-sub が受け皿）
  { slug: 'koenji-sub', name: '高円寺',  parentSlugs: ['koenji'], cityMatch: ['杉並区'], stationMatch: ['高円寺'] },
  { slug: 'asagaya',    name: '阿佐ケ谷', parentSlugs: ['koenji'], cityMatch: [],         stationMatch: ['阿佐ケ谷'] },
  { slug: 'ogikubo',    name: '荻窪',    parentSlugs: ['koenji'], cityMatch: [],          stationMatch: ['荻窪'] },

  // 中野エリア（中野区 → nakano-sub が受け皿）
  { slug: 'nakano-sub', name: '中野', parentSlugs: ['nakano'], cityMatch: ['中野区'], stationMatch: ['中野'] },

  // 池袋エリア（豊島区 → ikebukuro-sub が受け皿）
  { slug: 'ikebukuro-sub', name: '池袋', parentSlugs: ['ikebukuro'], cityMatch: ['豊島区'], stationMatch: ['池袋'] },

  // 巣鴨エリア（文京区 → otsuka が受け皿。大塚駅は豊島区だが文京区と隣接し地理的に最近）
  { slug: 'sugamo-sub', name: '巣鴨', parentSlugs: ['sugamo'], cityMatch: [],         stationMatch: ['巣鴨'] },
  { slug: 'otsuka',     name: '大塚', parentSlugs: ['sugamo'], cityMatch: ['文京区'], stationMatch: ['大塚'] },

  // 上野エリア（台東区 → ueno-sub が受け皿）
  { slug: 'ueno-sub', name: '上野', parentSlugs: ['ueno'], cityMatch: ['台東区'], stationMatch: ['上野'] },
  { slug: 'asakusa',  name: '浅草', parentSlugs: ['ueno'], cityMatch: [],         stationMatch: ['浅草'] },

  // 新宿エリア（新宿区・新宿駅は shinjuku 子エリア自体が受け皿。孫エリアは作成しない方針）
  { slug: 'shinjuku-3chome', name: '新宿三丁目', parentSlugs: ['shinjuku'], cityMatch: [], stationMatch: ['新宿三丁目'] },
  { slug: 'nishi-shinjuku',  name: '西新宿',     parentSlugs: ['shinjuku'], cityMatch: [],         stationMatch: ['西新宿'] },
  { slug: 'takadanobaba',    name: '高田馬場',   parentSlugs: ['shinjuku'], cityMatch: [],          stationMatch: ['高田馬場'] },
  { slug: 'shin-okubo',      name: '新大久保',   parentSlugs: ['shinjuku'], cityMatch: [],          stationMatch: ['新大久保'] },

  // 歌舞伎町エリア（address_line1 の先頭一致）
  { slug: 'kabukicho-sub', name: '歌舞伎町', parentSlugs: ['kabukicho'], cityMatch: [], townMatch: ['歌舞伎町'] },

  // 秋葉原エリア（千代田区は神田エリアが担当）
  { slug: 'akihabara-sub', name: '秋葉原', parentSlugs: ['akihabara'], cityMatch: [], stationMatch: ['秋葉原'] },

  // 神田エリア（千代田区 → kanda-sub が受け皿）
  { slug: 'kanda-sub', name: '神田', parentSlugs: ['kanda'], cityMatch: ['千代田区'], stationMatch: ['神田'] },

  // 錦糸町エリア（墨田区 → kinshicho-sub が受け皿）
  { slug: 'kinshicho-sub', name: '錦糸町', parentSlugs: ['kinshicho'], cityMatch: ['墨田区'], stationMatch: ['錦糸町'] },
  { slug: 'ryogoku',       name: '両国',   parentSlugs: ['kinshicho'], cityMatch: [],          stationMatch: ['両国'] },

  // 小岩エリア（cityMatch なし：江戸川区は葛西エリアが担当）
  { slug: 'koiwa-sub',  name: '小岩',   parentSlugs: ['koiwa'], cityMatch: [], stationMatch: ['小岩'] },
  { slug: 'shin-koiwa', name: '新小岩', parentSlugs: ['koiwa'], cityMatch: [], stationMatch: ['新小岩'] },

  // 世田谷エリア（世田谷区 → sangenjaya が受け皿）
  { slug: 'sangenjaya',    name: '三軒茶屋', parentSlugs: ['setagaya'], cityMatch: ['世田谷区'], stationMatch: ['三軒茶屋'] },
  { slug: 'shimokitazawa', name: '下北沢',   parentSlugs: ['setagaya'], cityMatch: [],           stationMatch: ['下北沢'] },

  // 中目黒エリア（目黒区 → nakameguro-sub が受け皿）
  { slug: 'nakameguro-sub', name: '中目黒',   parentSlugs: ['nakameguro'], cityMatch: ['目黒区'], stationMatch: ['中目黒'] },
  { slug: 'jiyugaoka',      name: '自由が丘', parentSlugs: ['nakameguro'], cityMatch: [],          stationMatch: ['自由が丘'] },

  // 渋谷エリア（渋谷区 → shibuya-sub が受け皿）
  { slug: 'shibuya-sub', name: '渋谷', parentSlugs: ['shibuya'], cityMatch: ['渋谷区'], stationMatch: ['渋谷'] },

  // 恵比寿エリア（渋谷区・目黒区はすでに他エリアが担当 → cityMatch なし）
  { slug: 'ebisu-sub', name: '恵比寿', parentSlugs: ['ebisu'], cityMatch: [], stationMatch: ['恵比寿'] },
  { slug: 'meguro',    name: '目黒',   parentSlugs: ['ebisu'], cityMatch: [], stationMatch: ['目黒'] },

  // 港区エリア（港区 → akasaka が受け皿）
  { slug: 'akasaka',  name: '赤坂',  parentSlugs: ['minatoku'], cityMatch: ['港区'], stationMatch: ['赤坂'] },
  { slug: 'roppongi', name: '六本木', parentSlugs: ['minatoku'], cityMatch: [],       stationMatch: ['六本木'] },

  // 五反田エリア（品川区 → gotanda-sub が受け皿）
  { slug: 'gotanda-sub', name: '五反田', parentSlugs: ['gotanda'], cityMatch: ['品川区'], stationMatch: ['五反田'] },
  { slug: 'shinagawa',   name: '品川',   parentSlugs: ['gotanda'], cityMatch: [],          stationMatch: ['品川'] },
  { slug: 'oimachi',     name: '大井町', parentSlugs: ['gotanda'], cityMatch: [],          stationMatch: ['大井町'] },

  // 蒲田エリア（大田区 → kamata-sub が受け皿）
  { slug: 'kamata-sub', name: '蒲田', parentSlugs: ['kamata'], cityMatch: ['大田区'], stationMatch: ['蒲田'] },
  { slug: 'omori',      name: '大森', parentSlugs: ['kamata'], cityMatch: [],          stationMatch: ['大森'] },

  // 新橋エリア（中央区 → ginza が受け皿）
  { slug: 'ginza',      name: '銀座', parentSlugs: ['shinbashi'], cityMatch: ['中央区'], stationMatch: ['銀座'] },
  { slug: 'tsukishima', name: '月島', parentSlugs: ['shinbashi'], cityMatch: [],          stationMatch: ['月島'] },
  { slug: 'tsukiji',    name: '築地', parentSlugs: ['shinbashi'], cityMatch: [],          stationMatch: ['築地'] },

  // 葛西エリア（江東区 → toyocho、江戸川区 → kasai-sub が受け皿）
  { slug: 'toyocho',          name: '東陽町',   parentSlugs: ['kasai'], cityMatch: ['江東区'],  stationMatch: ['東陽町'] },
  { slug: 'kasai-sub',        name: '葛西',     parentSlugs: ['kasai'], cityMatch: ['江戸川区'], stationMatch: ['葛西'] },
  { slug: 'monzen-nakacho',   name: '門前仲町', parentSlugs: ['kasai'], cityMatch: [],           stationMatch: ['門前仲町'] },
  { slug: 'nishi-kasai',      name: '西葛西',   parentSlugs: ['kasai'], cityMatch: [],           stationMatch: ['西葛西'] },

  // ── 西東京 子エリア ────────────────────────────────────────────────
  // stationMatch は持たず、孫エリアが判定を担当する
  { slug: 'kichijoji', name: '吉祥寺エリア', parentSlugs: ['tokyo-west'], cityMatch: [] },
  { slug: 'tachikawa', name: '立川エリア',   parentSlugs: ['tokyo-west'], cityMatch: [] },
  { slug: 'hachioji',  name: '八王子エリア', parentSlugs: ['tokyo-west'], cityMatch: [] },
  { slug: 'machida',   name: '町田エリア',   parentSlugs: ['tokyo-west'], cityMatch: [] },

  // ── 西東京 孫エリア（暫定・後日細分化予定）───────────────────────
  { slug: 'kichijoji-sub', name: '吉祥寺', parentSlugs: ['kichijoji'], cityMatch: ['武蔵野市'], stationMatch: ['吉祥寺', '三鷹', '西荻窪'] },
  { slug: 'tachikawa-sub', name: '立川',   parentSlugs: ['tachikawa'], cityMatch: ['立川市'],   stationMatch: ['立川', '西国立', '立川北', '立川南'] },
  { slug: 'hachioji-sub',  name: '八王子', parentSlugs: ['hachioji'],  cityMatch: ['八王子市'], stationMatch: ['八王子', '京王八王子', '西八王子'] },
  { slug: 'machida-sub',   name: '町田',   parentSlugs: ['machida'],   cityMatch: ['町田市'],   stationMatch: ['町田', '玉川学園前'] },

  // ── 神奈川 子エリア ────────────────────────────────────────────────
  { slug: 'kannaichi',     name: '関内エリア',     parentSlugs: ['kanagawa'], cityMatch: [] },
  { slug: 'yokohama',      name: '横浜エリア',     parentSlugs: ['kanagawa'], cityMatch: [] },
  { slug: 'kawasaki',      name: '川崎エリア',     parentSlugs: ['kanagawa'], cityMatch: [] },
  { slug: 'mizonokuchi',   name: '溝の口エリア',   parentSlugs: ['kanagawa'], cityMatch: [] },
  { slug: 'musashikosugi', name: '武蔵小杉エリア', parentSlugs: ['kanagawa'], cityMatch: [] },
  { slug: 'shonan',        name: '湘南エリア',     parentSlugs: ['kanagawa'], cityMatch: [] },

  // ── 神奈川 孫エリア ─────────────────────────────────────────────────
  { slug: 'kannaichi-sub',     name: '関内',   parentSlugs: ['kannaichi'],     cityMatch: ['横浜市中区'],                                    stationMatch: ['桜木町', '関内'] },
  { slug: 'yokohama-sub',      name: '横浜',   parentSlugs: ['yokohama'],      cityMatch: ['横浜市西区', '横浜市神奈川区'],                   stationMatch: ['横浜'] },
  { slug: 'kawasaki-sub',      name: '川崎',   parentSlugs: ['kawasaki'],      cityMatch: ['川崎市川崎区', '川崎市幸区'],                    stationMatch: ['川崎'] },
  { slug: 'mizonokuchi-sub',   name: '溝の口', parentSlugs: ['mizonokuchi'],   cityMatch: ['川崎市高津区', '川崎市宮前区', '横浜市青葉区'],   stationMatch: ['武蔵新城', '武蔵溝ノ口', '鷺沼', 'たまプラーザ'] },
  { slug: 'musashikosugi-sub', name: '武蔵小杉', parentSlugs: ['musashikosugi'], cityMatch: ['川崎市中原区'],                                stationMatch: ['元住吉', '武蔵小杉'] },
  { slug: 'shonan-sub',        name: '湘南',   parentSlugs: ['shonan'],        cityMatch: ['藤沢市', '鎌倉市'],                              stationMatch: ['藤沢', '湘南台', '大船'] },

  // ── 埼玉 子エリア ──────────────────────────────────────────────────
  { slug: 'omiya',      name: '大宮エリア', parentSlugs: ['saitama'], cityMatch: [] },
  { slug: 'urawa',      name: '浦和エリア', parentSlugs: ['saitama'], cityMatch: [] },
  { slug: 'kawaguchi',  name: '川口エリア', parentSlugs: ['saitama'], cityMatch: [] },
  { slug: 'kawagoe',    name: '川越エリア', parentSlugs: ['saitama'], cityMatch: [] },
  { slug: 'tokorozawa', name: '所沢エリア', parentSlugs: ['saitama'], cityMatch: [] },

  // ── 埼玉 孫エリア ──────────────────────────────────────────────────
  { slug: 'omiya-sub',      name: '大宮', parentSlugs: ['omiya'],      cityMatch: ['さいたま市大宮区'],                           stationMatch: ['大宮'] },
  { slug: 'urawa-sub',      name: '浦和', parentSlugs: ['urawa'],      cityMatch: ['さいたま市浦和区', 'さいたま市南区'],          stationMatch: ['浦和', '南浦和'] },
  { slug: 'kawaguchi-sub',  name: '川口', parentSlugs: ['kawaguchi'],  cityMatch: ['川口市'],                                     stationMatch: ['川口', '西川口', '蕨', '戸田'] },
  { slug: 'kawagoe-sub',    name: '川越', parentSlugs: ['kawagoe'],    cityMatch: ['川越市'],                                     stationMatch: ['川越', '本川越'] },
  { slug: 'tokorozawa-sub', name: '所沢', parentSlugs: ['tokorozawa'], cityMatch: ['所沢市'],                                     stationMatch: ['所沢', '新所沢'] },

  // ── 千葉 子エリア ──────────────────────────────────────────────────
  { slug: 'chiba-chuo', name: '千葉エリア',         parentSlugs: ['chiba'], cityMatch: [] },
  { slug: 'funabashi',  name: '船橋エリア',         parentSlugs: ['chiba'], cityMatch: [] },
  { slug: 'kashiwa',    name: '松戸・柏エリア',     parentSlugs: ['chiba'], cityMatch: [] },
  { slug: 'ichikawa',   name: '市川・本八幡エリア', parentSlugs: ['chiba'], cityMatch: [] },

  // ── 千葉 孫エリア ──────────────────────────────────────────────────
  { slug: 'chiba-chuo-sub', name: '千葉',         parentSlugs: ['chiba-chuo'], cityMatch: ['千葉市中央区'],    stationMatch: ['千葉', '栄町', '千葉中央', '葭川公園', '本千葉'] },
  { slug: 'funabashi-sub',  name: '船橋',         parentSlugs: ['funabashi'],  cityMatch: ['船橋市'],          stationMatch: ['船橋', '西船橋', '浦安', '南行徳', '津田沼'] },
  { slug: 'kashiwa-sub',    name: '松戸・柏',     parentSlugs: ['kashiwa'],    cityMatch: ['松戸市', '柏市'],  stationMatch: ['松戸', '柏'] },
  { slug: 'ichikawa-sub',   name: '市川・本八幡', parentSlugs: ['ichikawa'],   cityMatch: ['市川市'],          stationMatch: ['市川', '本八幡'] },
];

// ── ヘルパー ──────────────────────────────────────────────────────────

// AREAS は build 時固定のためモジュールレベルで Map に展開。全 slug lookup が O(1) になる
const AREA_BY_SLUG = new Map(AREAS.map((a) => [a.slug, a]));

/**
 * AREAS データの整合性を検証する（循環参照・親欠落の検知）。
 * 違反時は地名入り Error を throw する。
 * テストから任意の AreaDef[] を渡して不正データを検証できる。
 */
export function assertAreasValid(areas: AreaDef[] = AREAS): void {
  const bySlug = areas === AREAS ? AREA_BY_SLUG : new Map(areas.map((a) => [a.slug, a]));

  for (const area of areas) {
    if (area.parentSlugs.length > 1) {
      throw new Error(`複数親: ${area.name} は単一親前提だが ${area.parentSlugs.length} 件の親`);
    }

    const chain: string[] = [area.name];
    const visited = new Set<string>([area.slug]);
    let current = area;

    while (current.parentSlugs.length > 0) {
      const pSlug = current.parentSlugs[0];
      const parent = bySlug.get(pSlug);

      if (!parent) {
        throw new Error(`親未定義: ${chain[0]} の親 ${pSlug} が無い`);
      }
      if (visited.has(pSlug)) {
        chain.push(parent.name);
        throw new Error(`循環参照: ${chain.join(' → ')}`);
      }

      visited.add(pSlug);
      chain.push(parent.name);
      current = parent;
    }
  }
}

// build/起動時に throw して壊れたデータをデプロイさせない（fail-fast）
assertAreasValid();

export function getAreaBySlug(slug: string, areaData?: AreaDef[]): AreaDef | undefined {
  if (!areaData || areaData === AREAS) return AREA_BY_SLUG.get(slug);
  return areaData.find((a) => a.slug === slug);
}

export function getParentAreas(areaData: AreaDef[] = AREAS): AreaDef[] {
  return areaData.filter((a) => a.parentSlugs.length === 0);
}

export function getChildAreas(parentSlug: string, areaData: AreaDef[] = AREAS): AreaDef[] {
  return areaData.filter((a) => a.parentSlugs.includes(parentSlug));
}

/** 葉ノード（子を持たないエリア）の slug セット。孫エリア = ページなし */
export const LEAF_SLUGS: ReadonlySet<string> = new Set(
  AREAS
    .filter((a) => a.parentSlugs.length > 0)
    .filter((a) => !AREAS.some((b) => b.parentSlugs.includes(a.slug)))
    .map((a) => a.slug),
);

/** 葉ノード slug セットを返す（DB データ対応版。静的 AREAS の場合は事前計算済みの LEAF_SLUGS） */
export function getLeafSlugSet(areaData: AreaDef[] = AREAS): ReadonlySet<string> {
  if (areaData === AREAS) return LEAF_SLUGS;
  return new Set(
    areaData
      .filter((a) => a.parentSlugs.length > 0)
      .filter((a) => !areaData.some((b) => b.parentSlugs.includes(a.slug)))
      .map((a) => a.slug),
  );
}

/** 自エリア + 全子孫エリアを返す（再帰） */
function getAllDescendants(slug: string, areaData: AreaDef[] = AREAS): AreaDef[] {
  const children = getChildAreas(slug, areaData);
  if (children.length === 0) return [];
  return [...children, ...children.flatMap((c) => getAllDescendants(c.slug, areaData))];
}

/** エリア自身 + 全子孫の cityMatch を合算して返す（親・子エリアページ用） */
export function getAllCitiesForArea(slug: string, areaData: AreaDef[] = AREAS): string[] {
  const area = getAreaBySlug(slug, areaData);
  if (!area) return [];
  const descendants = getAllDescendants(slug, areaData);
  return [...new Set([...area.cityMatch, ...descendants.flatMap((a) => a.cityMatch)])];
}

/** エリア自身 + 全子孫の stationMatch を合算して返す（親・子エリアページ用） */
export function getAllStationNamesForArea(slug: string, areaData: AreaDef[] = AREAS): string[] {
  const area = getAreaBySlug(slug, areaData);
  if (!area) return [];
  const descendants = getAllDescendants(slug, areaData);
  return [...new Set([
    ...(area.stationMatch ?? []),
    ...descendants.flatMap((a) => a.stationMatch ?? []),
  ])];
}

/** エリア自身 + 全子孫の townMatch を合算して返す（親・子エリアページ用） */
export function getAllTownMatchForArea(slug: string, areaData: AreaDef[] = AREAS): string[] {
  const area = getAreaBySlug(slug, areaData);
  if (!area) return [];
  const descendants = getAllDescendants(slug, areaData);
  return [...new Set([
    ...(area.townMatch ?? []),
    ...descendants.flatMap((a) => a.townMatch ?? []),
  ])];
}

/**
 * 1店舗が属する孫エリア（葉ノード）の AreaDef 配列を返す（表示・判定の共通関数）。
 * 優先順位: townMatch > stationMatch > cityMatch
 */
export function getAreaDefsForShop(
  city: string,
  stationNames: string[],
  addressLine1 = '',
  areaData: AreaDef[] = AREAS,
): AreaDef[] {
  return getChildAreaSlugsForShop(city, stationNames, addressLine1, areaData)
    .map((slug) => getAreaBySlug(slug, areaData))
    .filter((a): a is AreaDef => a !== undefined);
}

export type ShopAreaMatch = {
  slug: string;
  matchType: 'TW' | 'ST' | 'CY';
  /** 勝った条件の値（townMatch プレフィックス / 駅名 / 市区町村名） */
  matchedValue: string;
};

/**
 * 1店舗が属するエリアと、判定で実際に勝った条件を返す（エリア判定ロジックの単一実装）。
 * 表示・集計で判定根拠が必要な場合は必ずこの関数を使い、優先順位を再実装しない。
 * 優先順位: townMatch（最長一致）> stationMatch（登録順・葉 > 中間ノード）> cityMatch（葉 > 中間ノード）
 */
export function resolveShopAreaMatch(
  city: string,
  stationNames: string[],
  addressLine1 = '',
  areaData: AreaDef[] = AREAS,
): ShopAreaMatch | null {
  const leafSlugs = getLeafSlugSet(areaData);
  const leaves = areaData.filter((a) => leafSlugs.has(a.slug));

  // 1. townMatch（最強・最長プレフィックス1件）
  if (addressLine1) {
    const best = leaves
      .flatMap((a) => (a.townMatch ?? []).map((prefix) => ({ slug: a.slug, prefix })))
      .filter(({ prefix }) => addressLine1.startsWith(prefix))
      .sort((a, b) => b.prefix.length - a.prefix.length)[0];
    if (best) return { slug: best.slug, matchType: 'TW', matchedValue: best.prefix };
  }

  // stationMatch/cityMatch を持つ中間の子エリア（shinjuku 特例の受け皿）
  const nonLeafChildren = areaData.filter(
    (a) => a.parentSlugs.length > 0 && !leafSlugs.has(a.slug),
  );

  // 2. stationMatch（station_accesses の登録順で最初にマッチしたエリア1件。葉 > 中間ノードの順で照合）
  for (const station of stationNames) {
    const leafMatch = leaves.find((a) => (a.stationMatch ?? []).includes(station));
    if (leafMatch) return { slug: leafMatch.slug, matchType: 'ST', matchedValue: station };
    const childMatch = nonLeafChildren.find((a) => (a.stationMatch ?? []).includes(station));
    if (childMatch) return { slug: childMatch.slug, matchType: 'ST', matchedValue: station };
  }

  // 3. cityMatch（フォールバック・1件。葉 > 中間ノードの順で照合）
  const byCity = leaves.find((a) => a.cityMatch.includes(city));
  if (byCity) return { slug: byCity.slug, matchType: 'CY', matchedValue: city };
  const byCityFallback = nonLeafChildren.find((a) => a.cityMatch.includes(city));
  return byCityFallback
    ? { slug: byCityFallback.slug, matchType: 'CY', matchedValue: city }
    : null;
}

/**
 * 1店舗が属する孫エリア（葉ノード）の slug を返す。常に1件以下。
 * resolveShopAreaMatch の薄いラッパー（slug のみ必要な場合に使う）。
 */
export function getChildAreaSlugsForShop(
  city: string,
  stationNames: string[],
  addressLine1 = '',
  areaData: AreaDef[] = AREAS,
): string[] {
  const match = resolveShopAreaMatch(city, stationNames, addressLine1, areaData);
  return match ? [match.slug] : [];
}

/**
 * slug からルートエリア（親なし）の slug を返す。AreaBadge の配色キーに使う。
 * DB 管理エリアを扱う場合は必ず areaData に DB 定義を渡すこと（静的 AREAS には新規エリアが無い）。
 */
export function getRootAreaSlug(slug: string, areaData: AreaDef[] = AREAS): string | undefined {
  let area = getAreaBySlug(slug, areaData);
  while (area && area.parentSlugs.length > 0) {
    area = getAreaBySlug(area.parentSlugs[0], areaData);
  }
  return area?.slug;
}

/**
 * slug 自身 + 祖先エリア（ルートまで）の slug を返す。
 * 例）ikebukuro-sub → ['ikebukuro-sub', 'ikebukuro', 'tokyo-23']
 * エリア絞り込み（親エリア選択で配下すべてにマッチさせる）に使う。
 */
export function getAreaAncestors(slug: string, areaData: AreaDef[] = AREAS): string[] {
  const chain: string[] = [];
  let current = getAreaBySlug(slug, areaData);
  while (current) {
    chain.push(current.slug);
    current = current.parentSlugs.length > 0 ? getAreaBySlug(current.parentSlugs[0], areaData) : undefined;
  }
  return chain;
}

/**
 * 1店舗が属するエリアの slug チェーンを返す（リーフ slug ＋ その親である子エリア slug）。
 * JobListItem.areaSlugs に格納し、AreaTreeFilter の絞り込みや件数集計に使う。
 *
 * 例）ikebukuro-sub（葉）→ ['ikebukuro-sub', 'ikebukuro']
 *     kichijoji-sub（葉）→ ['kichijoji-sub', 'kichijoji']
 */
export function getAreaSlugChainForShop(
  city: string,
  stationNames: string[],
  addressLine1 = '',
  areaData: AreaDef[] = AREAS,
): string[] {
  const leafSlugs = getChildAreaSlugsForShop(city, stationNames, addressLine1, areaData);
  if (leafSlugs.length === 0) return [];

  const chain = new Set<string>(leafSlugs);
  for (const leafSlug of leafSlugs) {
    const leaf = getAreaBySlug(leafSlug, areaData);
    if (!leaf) continue;
    for (const parentSlug of leaf.parentSlugs) {
      const parent = getAreaBySlug(parentSlug, areaData);
      // ルートエリア（parentSlugs が空）は除外。子エリアのみ追加
      if (parent && parent.parentSlugs.length > 0) {
        chain.add(parentSlug);
      }
    }
  }
  return [...chain];
}

/**
 * 任意エリア slug から「子エリア」（親がルートエリアの直接の子）slug を返す。
 * - 自身が子エリア → 自身を返す
 * - 自身が孫エリア → 親（子エリア）を返す
 * - ルートエリア / 不明 → undefined
 */
export function getChildAreaSlug(slug: string, areaData: AreaDef[] = AREAS, _visited: Set<string> = new Set()): string | undefined {
  if (_visited.has(slug)) return undefined; // 循環参照ガード
  _visited.add(slug);

  const area = getAreaBySlug(slug, areaData);
  if (!area || area.parentSlugs.length === 0) return undefined;

  const isChildArea = area.parentSlugs.some(
    (p) => (getAreaBySlug(p, areaData)?.parentSlugs.length ?? 1) === 0
  );
  if (isChildArea) return slug;

  for (const pSlug of area.parentSlugs) {
    if (!getAreaBySlug(pSlug, areaData)) {
      console.warn(`[areas] getChildAreaSlug: parent slug "${pSlug}" not found (from "${slug}")`);
      continue;
    }
    const result = getChildAreaSlug(pSlug, areaData, _visited);
    if (result) return result;
  }
  return undefined;
}
