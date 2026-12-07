// 架空の通知10件（モックデータの初期値・SSOT）。
// トップページ（/admin）の通知欄で「運営スタッフに届くアクション」を再現する。
// 既読フラグは可変状態なので lib/mock/store.ts がここから初期化する（このファイル自体は不変で保つ）。
// 参照する店舗・求人・応募者は lib/mock/{shops,jobs,users,applications}.ts に実在するものを使うこと。

export type MockNotificationType =
  /** 求職者が求人をお気に入り登録した */
  | 'favorite'
  /** 求人へ応募が入った */
  | 'application'
  /** 店舗メモ・会員メモで運営スタッフにメンションされた */
  | 'mention'
  /** 他スタッフからの公開承認依頼 */
  | 'approval';

export type MockNotification = {
  id: string;
  type: MockNotificationType;
  /** 行動主体の表示名（求職者名・スタッフ名・「求職者3名」などの集約表現） */
  actorName: string;
  /** 関連店舗（お気に入り店舗との突き合わせにも使う）。店舗に紐付かない通知は null */
  shopId: string | null;
  /** 通知の本文（対象の求人名・メモ抜粋など） */
  body: string;
  /** 遷移先。デモに存在する4ページのいずれかを指すこと */
  href: string;
  createdAt: string;
  read: boolean;
};

/** 通知種別の見出し文言（一覧の1行目） */
export const NOTIFICATION_TYPE_LABEL: Record<MockNotificationType, string> = {
  favorite:    'お気に入りに登録されました',
  application: '応募がありました',
  mention:     'メンションされました',
  approval:    '承認をお願いします',
};

export const MOCK_NOTIFICATIONS: MockNotification[] = [
  {
    id: 'notif-001',
    type: 'approval',
    actorName: '佐藤 健一',
    shopId: 'shop-003',
    body: 'バー・ルーナ 池袋店「バーテンダー（経験者優遇）」の原稿修正に公開承認をお願いします。',
    href: '/admin/jobs',
    createdAt: '2026-08-01T14:20:00+09:00',
    read: false,
  },
  {
    id: 'notif-002',
    type: 'favorite',
    actorName: '求職者3名',
    shopId: 'shop-006',
    body: 'カフェ・ブルーム 横浜店「ホールスタッフ（土日祝時給UP）」が新たにお気に入り登録されました。',
    href: '/admin/jobs',
    createdAt: '2026-08-01T09:05:00+09:00',
    read: false,
  },
  {
    id: 'notif-003',
    type: 'application',
    actorName: '相沢 ゆい',
    shopId: 'shop-001',
    body: 'カフェ・ブルーム 新宿店「ホールスタッフ（週2日〜OK）」にLINEから応募がありました。',
    href: '/admin/applications',
    createdAt: '2026-07-31T21:40:00+09:00',
    read: false,
  },
  {
    id: 'notif-004',
    type: 'application',
    actorName: '佐々木 彩',
    shopId: 'shop-002',
    body: 'ビストロ・ソレイユ 渋谷店「キッチンスタッフ（ランチ帯）」にWebフォームから応募がありました。',
    href: '/admin/applications',
    createdAt: '2026-07-31T18:05:00+09:00',
    read: false,
  },
  {
    id: 'notif-005',
    type: 'mention',
    actorName: '鈴木 美咲',
    shopId: 'shop-003',
    body: '店舗メモ：「@山田 花子 池袋店、店長交代後の応募受付先を確認しておいてください。」',
    href: '/admin/shops',
    createdAt: '2026-07-31T17:10:00+09:00',
    read: false,
  },
  {
    id: 'notif-006',
    type: 'application',
    actorName: 'LINEゲスト',
    shopId: 'shop-003',
    body: 'バー・ルーナ 池袋店「バーテンダー（経験者優遇）」にLINEから応募がありました。',
    href: '/admin/applications',
    createdAt: '2026-07-30T23:15:00+09:00',
    read: true,
  },
  {
    id: 'notif-007',
    type: 'approval',
    actorName: '鈴木 美咲',
    shopId: 'shop-002',
    body: 'ビストロ・ソレイユ 渋谷店「ソムリエ見習い・ドリンク担当」の予約公開設定に承認をお願いします。',
    href: '/admin/jobs',
    createdAt: '2026-07-30T11:40:00+09:00',
    read: true,
  },
  {
    id: 'notif-008',
    type: 'favorite',
    actorName: '高橋 みなみ',
    shopId: 'shop-001',
    body: 'カフェ・ブルーム 新宿店「バリスタ（未経験歓迎・研修あり）」がお気に入り登録されました。',
    href: '/admin/jobs',
    createdAt: '2026-07-29T20:30:00+09:00',
    read: true,
  },
  {
    id: 'notif-009',
    type: 'mention',
    actorName: '佐藤 健一',
    shopId: 'shop-001',
    body: '店舗メモ：「@山田 花子 新宿店は写真の差し替えを提案予定です。次回訪問時に共有します。」',
    href: '/admin/shops',
    createdAt: '2026-07-29T15:00:00+09:00',
    read: true,
  },
  {
    id: 'notif-010',
    type: 'application',
    actorName: '中村 蒼太',
    shopId: 'shop-008',
    body: 'ベーカリー・アオゾラ 上野店「パン製造・販売スタッフ（早朝）」に電話応募の記録が追加されました。',
    href: '/admin/applications',
    createdAt: '2026-07-28T10:15:00+09:00',
    read: true,
  },
];
