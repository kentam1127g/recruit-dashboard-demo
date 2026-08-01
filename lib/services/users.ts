// スタッフ・作成者まわりのサービスモック（元は profiles テーブル + 60秒キャッシュ）。
// 同名 export・同シグネチャを維持する。

import { MOCK_STAFF } from '@/lib/mock/staff';

export type CreatorOption = { id: string; name: string };

/** admin 一覧の「作成者」フィルタ選択肢 */
export async function getCachedCreatorOptions(): Promise<CreatorOption[]> {
  return MOCK_STAFF.map((s) => ({ id: s.id, name: s.name }));
}
