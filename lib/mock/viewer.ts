/**
 * 固定の管理者 Viewer（認証なしデモ用）。
 * 元システムの getCurrentViewer() 相当が必要な箇所はこれを返す。
 */
export type MockViewer = {
  user: { id: string; email: string };
  role: 'admin';
  displayName: string;
};

export const MOCK_VIEWER: MockViewer = {
  user: { id: 'staff-001', email: 'demo-admin@example.com' },
  role: 'admin',
  displayName: '山田 花子',
};

export async function getCurrentViewer(): Promise<MockViewer> {
  return MOCK_VIEWER;
}
