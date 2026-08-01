// 架空の求人12件（モックデータの初期値）。
// 基盤フェーズでは店舗ドロワーの「求人一覧」表示に必要な最小フィールドのみ定義。
// 求人一覧ページの移植で列が足りない場合はこの型にフィールドを追加して拡張する。

export type MockJob = {
  id: string;
  shop_id: string;
  title: string;
  status: 'draft' | 'published' | 'closed';
  /** 未来日時なら「予約公開」、null は未公開 */
  published_at: string | null;
  /** 過去日時なら掲載期限切れ（EffectiveStatus は closed 扱い） */
  valid_through: string | null;
  deleted_at: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
};

export const MOCK_JOBS: MockJob[] = [
  {
    id: 'job-001', shop_id: 'shop-001', title: 'ホールスタッフ（週2日〜OK）',
    status: 'published', published_at: '2026-06-01T10:00:00+09:00', valid_through: null,
    deleted_at: null, created_by: 'staff-001', created_at: '2026-05-28T10:00:00+09:00', updated_at: '2026-07-20T10:00:00+09:00',
  },
  {
    id: 'job-002', shop_id: 'shop-001', title: 'バリスタ（未経験歓迎・研修あり）',
    status: 'published', published_at: '2026-06-15T10:00:00+09:00', valid_through: null,
    deleted_at: null, created_by: 'staff-002', created_at: '2026-06-10T10:00:00+09:00', updated_at: '2026-07-25T10:00:00+09:00',
  },
  {
    id: 'job-003', shop_id: 'shop-001', title: '早朝オープニングスタッフ',
    status: 'draft', published_at: null, valid_through: null,
    deleted_at: null, created_by: 'staff-001', created_at: '2026-07-28T10:00:00+09:00', updated_at: '2026-07-28T10:00:00+09:00',
  },
  {
    id: 'job-004', shop_id: 'shop-002', title: 'キッチンスタッフ（ランチ帯）',
    status: 'published', published_at: '2026-05-20T10:00:00+09:00', valid_through: null,
    deleted_at: null, created_by: 'staff-002', created_at: '2026-05-15T10:00:00+09:00', updated_at: '2026-07-10T10:00:00+09:00',
  },
  {
    id: 'job-005', shop_id: 'shop-002', title: 'ソムリエ見習い・ドリンク担当',
    status: 'published', published_at: '2027-01-06T10:00:00+09:00', valid_through: null,
    deleted_at: null, created_by: 'staff-002', created_at: '2026-07-22T10:00:00+09:00', updated_at: '2026-07-22T10:00:00+09:00',
  },
  {
    id: 'job-006', shop_id: 'shop-003', title: 'バーテンダー（経験者優遇）',
    status: 'published', published_at: '2026-06-05T10:00:00+09:00', valid_through: null,
    deleted_at: null, created_by: 'staff-001', created_at: '2026-06-01T10:00:00+09:00', updated_at: '2026-07-30T10:00:00+09:00',
  },
  {
    id: 'job-007', shop_id: 'shop-003', title: '週末フロアスタッフ',
    status: 'published', published_at: '2026-04-01T10:00:00+09:00', valid_through: '2026-06-30T23:59:59+09:00',
    deleted_at: null, created_by: 'staff-003', created_at: '2026-03-25T10:00:00+09:00', updated_at: '2026-06-30T10:00:00+09:00',
  },
  {
    id: 'job-008', shop_id: 'shop-004', title: '洋菓子製造スタッフ（パティシエ補助）',
    status: 'published', published_at: '2026-07-01T10:00:00+09:00', valid_through: null,
    deleted_at: null, created_by: 'staff-003', created_at: '2026-06-25T10:00:00+09:00', updated_at: '2026-07-15T10:00:00+09:00',
  },
  {
    id: 'job-009', shop_id: 'shop-005', title: '雑貨販売スタッフ（レジ・品出し）',
    status: 'published', published_at: '2026-06-20T10:00:00+09:00', valid_through: null,
    deleted_at: null, created_by: 'staff-002', created_at: '2026-06-18T10:00:00+09:00', updated_at: '2026-07-08T10:00:00+09:00',
  },
  {
    id: 'job-010', shop_id: 'shop-006', title: 'ホールスタッフ（土日祝時給UP）',
    status: 'draft', published_at: null, valid_through: null,
    deleted_at: null, created_by: 'staff-001', created_at: '2026-07-26T10:00:00+09:00', updated_at: '2026-07-29T10:00:00+09:00',
  },
  {
    id: 'job-011', shop_id: 'shop-007', title: 'ディナー帯ホール・配膳スタッフ',
    status: 'published', published_at: '2026-05-10T10:00:00+09:00', valid_through: null,
    deleted_at: null, created_by: 'staff-003', created_at: '2026-05-08T10:00:00+09:00', updated_at: '2026-07-22T10:00:00+09:00',
  },
  {
    id: 'job-012', shop_id: 'shop-008', title: 'パン製造・販売スタッフ（早朝）',
    status: 'closed', published_at: '2026-03-01T10:00:00+09:00', valid_through: null,
    deleted_at: null, created_by: 'staff-002', created_at: '2026-02-25T10:00:00+09:00', updated_at: '2026-06-15T10:00:00+09:00',
  },
];
