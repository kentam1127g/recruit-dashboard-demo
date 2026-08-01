// 架空の運営スタッフ（作成者フィルタ・メモの記名などに使う）。実在名を避けること。

export type MockStaff = {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'editor';
};

export const MOCK_STAFF: MockStaff[] = [
  { id: 'staff-001', name: '山田 花子', email: 'demo-admin@example.com',  role: 'admin' },
  { id: 'staff-002', name: '佐藤 健一', email: 'k.sato@example.com',      role: 'editor' },
  { id: 'staff-003', name: '鈴木 美咲', email: 'm.suzuki@example.com',    role: 'editor' },
];
