// Server/Client 両方から使うため 'use client' を付けない共有モジュール。
// DB 相当の status は draft/published/closed の3値のみ。UI は派生4値で処理する
// （status を直接3値で分岐しない。導出はこの effectiveStatus に集約する）。

export type EffectiveStatus = 'scheduled' | 'published' | 'draft' | 'closed';

type StatusLike = { status: 'draft' | 'published' | 'closed'; publishedAt: string | null; validThrough?: string | null };

export function effectiveStatus(job: StatusLike): EffectiveStatus {
  if (job.status === 'published') {
    const now = new Date();
    if (job.publishedAt && new Date(job.publishedAt) > now)   return 'scheduled';
    if (job.validThrough && new Date(job.validThrough) < now) return 'closed'; // 掲載期限切れ
  }
  return job.status;
}

export const STATUS_LABEL: Record<EffectiveStatus, string> = {
  scheduled: '予約公開',
  published: '公開中',
  draft:     '下書き',
  closed:    '終了',
};

export const STATUS_BADGE: Record<EffectiveStatus, string> = {
  scheduled: 'text-blue-600',
  published: 'text-emerald-600',
  draft:     'text-amber-600',
  closed:    'text-ink/35',
};

export const STATUS_PRIORITY: Record<EffectiveStatus, number> = {
  scheduled: 1,
  published: 2,
  draft:     3,
  closed:    4,
};
