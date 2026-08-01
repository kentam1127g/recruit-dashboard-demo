import type { Metadata } from 'next';
import { AreaPageClient } from './_components/area-page-client';

export const metadata: Metadata = { title: 'エリア管理' };

// 元システムでは Server Component が DB からエリア・店舗を集計していたが、
// 静的エクスポートのデモでは集計をクライアント（AreaPageClient）へ移した。
// エリア設定タブでの変更をマッピング確認へライブ反映するためでもある。
export default function AdminAreasPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold">エリア管理</h1>
        <p className="mt-1 text-xs text-ink/50">
          エリア設定タブでエリアの作成・編集、マッピング確認タブで店舗の紐づきを確認。
        </p>
      </div>

      <AreaPageClient />
    </div>
  );
}
