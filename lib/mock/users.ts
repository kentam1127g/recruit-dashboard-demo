// 架空の応募者（会員 + LINE ゲスト）。実在名を避けること。
// 会員 = サイト登録済みユーザー（profiles 相当）。LINE ゲスト = LINE 経由で応募した未登録者。

export type MockUser = {
  id: string;
  displayName: string | null;
  /** LINE の表示名（連携済みの場合） */
  bookingName: string | null;
  email: string | null;
  role: 'member';
  lineConnected: boolean;
  lineSyncedAt: string | null;
  lastActiveAt: string | null;
  createdAt: string;
};

export const MOCK_USERS: MockUser[] = [
  {
    id: 'user-101',
    displayName: '相沢 ゆい',
    bookingName: 'ゆい',
    email: 'yui.aizawa@example.com',
    role: 'member',
    lineConnected: true,
    lineSyncedAt: '2026-07-28T21:10:00+09:00',
    lastActiveAt: '2026-07-31T22:45:00+09:00',
    createdAt: '2026-05-14T18:30:00+09:00',
  },
  {
    id: 'user-102',
    displayName: '高橋 みなみ',
    bookingName: null,
    email: 'minami.t@example.com',
    role: 'member',
    lineConnected: false,
    lineSyncedAt: null,
    lastActiveAt: '2026-07-30T12:20:00+09:00',
    createdAt: '2026-06-02T10:05:00+09:00',
  },
  {
    id: 'user-103',
    displayName: '中村 蒼太',
    bookingName: 'そうた',
    email: 'sota.nakamura@example.com',
    role: 'member',
    lineConnected: true,
    lineSyncedAt: '2026-07-19T09:40:00+09:00',
    lastActiveAt: '2026-07-29T08:15:00+09:00',
    createdAt: '2026-06-18T20:00:00+09:00',
  },
  {
    id: 'user-104',
    displayName: '小林 まりな',
    bookingName: null,
    email: 'marina.k@example.com',
    role: 'member',
    lineConnected: false,
    lineSyncedAt: null,
    lastActiveAt: '2026-07-25T17:50:00+09:00',
    createdAt: '2026-07-01T13:25:00+09:00',
  },
  {
    id: 'user-105',
    displayName: '藤井 りん',
    bookingName: 'りんりん',
    email: null,
    role: 'member',
    lineConnected: true,
    lineSyncedAt: '2026-07-30T23:05:00+09:00',
    lastActiveAt: '2026-07-31T20:30:00+09:00',
    createdAt: '2026-07-12T19:45:00+09:00',
  },
  {
    id: 'user-106',
    displayName: '石田 ひかる',
    bookingName: null,
    email: 'hikaru.ishida@example.com',
    role: 'member',
    lineConnected: false,
    lineSyncedAt: null,
    lastActiveAt: '2026-07-18T11:00:00+09:00',
    createdAt: '2026-07-15T15:10:00+09:00',
  },
];

export function getMockUser(userId: string): MockUser | null {
  return MOCK_USERS.find((u) => u.id === userId) ?? null;
}

// ── LINE ゲスト（未登録の LINE 応募者。line_user_id が識別子） ────────────

export type MockLineGuest = {
  lineUserId: string;
  /** LINE の表示名 */
  name: string | null;
  email: string | null;
};

export const MOCK_LINE_GUESTS: MockLineGuest[] = [
  { lineUserId: 'U8f3d21c0a', name: 'さくら', email: null },
  { lineUserId: 'U5b77e4d19', name: 'りょう', email: 'ryo.line@example.com' },
  { lineUserId: 'U2c94aa617', name: null, email: null },
];

export function getMockLineGuest(lineUserId: string): MockLineGuest | null {
  return MOCK_LINE_GUESTS.find((g) => g.lineUserId === lineUserId) ?? null;
}
