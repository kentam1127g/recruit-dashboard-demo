// 応募一覧サービスのモック。元と同名 export（ApplicationChannel / ApplicationType /
// ApplicationListItem / listApplications）を維持する。
// デモ縮退（DEMO-DESIGN.md）: チャネルは web / line / tel の3種のみ。日程調整系のフィールドは持たない。
// フィルタ・検索はすべてクライアント側のため、ここは全件を新しい順で返すだけ。

import type { SupabaseClient } from '@/lib/supabase/server';
import type { AdminStatusValue } from '@/lib/constants/application-status';
import { listApplicationRows } from '@/lib/mock/applications-store';
import { getJob, getShop } from '@/lib/mock/store';
import { getMockUser, getMockLineGuest } from '@/lib/mock/users';

export type ApplicationChannel = 'web' | 'line' | 'tel';
export type ApplicationType =
  | 'web_member'  | 'web_guest'
  | 'line_member' | 'line_guest'
  | 'tel_member'  | 'tel_guest';

/** 応募チャネルの一覧（フィルタ配列用の SSOT） */
export const APPLICATION_CHANNELS = ['web', 'line', 'tel'] as const;

export type ApplicationListItem = {
  id: string;
  status: AdminStatusValue;
  name: string | null;
  email: string | null;
  message: string | null;
  createdAt: string;
  jobId: string | null;
  jobTitle: string;
  shopName: string;
  /** 会員応募：会員の表示名 */
  displayName: string | null;
  appType: ApplicationType;
  userId: string | null;
  lineUserId: string | null;
  lineLinked: boolean;
  shopId: string | null;
  ipAddress: string | null;
};

export async function listApplications(
  _supabase: SupabaseClient,
): Promise<{ data: ApplicationListItem[] }> {
  const rows = listApplicationRows()
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  const data = rows.map((row): ApplicationListItem => {
    const job  = getJob(row.job_id);
    const shop = job ? getShop(job.shop_id) : null;
    const member    = row.user_id ? getMockUser(row.user_id) : null;
    const lineGuest = row.line_user_id ? getMockLineGuest(row.line_user_id) : null;
    const appType = `${row.channel}_${row.user_id ? 'member' : 'guest'}` as ApplicationType;

    return {
      id: row.id,
      status: row.status,
      name: row.name ?? lineGuest?.name ?? null,
      email: row.email ?? member?.email ?? lineGuest?.email ?? null,
      message: row.message,
      createdAt: row.created_at,
      jobId: job?.id ?? null,
      jobTitle: job?.title ?? '-',
      shopName: shop?.name ?? '-',
      displayName: member?.displayName ?? null,
      appType,
      userId: row.user_id,
      lineUserId: row.line_user_id,
      lineLinked: !!(row.line_user_id || member?.lineConnected),
      shopId: shop?.id ?? null,
      ipAddress: row.applicant_ip,
    };
  });

  return { data };
}
