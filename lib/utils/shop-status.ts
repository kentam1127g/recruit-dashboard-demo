type JobRow = { status: string; deleted_at: string | null; published_at: string | null };

type DotColor = 'green' | 'blue' | null;

export function shopDot(jobs: JobRow[]): DotColor {
  const active = jobs.filter((j) => !j.deleted_at);
  const now    = new Date();
  if (active.some((j) => j.status === 'published' && (!j.published_at || new Date(j.published_at) <= now)))
    return 'green';
  if (active.some((j) => j.status === 'published' && j.published_at && new Date(j.published_at) > now))
    return 'blue';
  return null;
}

export function shopPriority(jobs: JobRow[]): number {
  const active = jobs.filter((j) => !j.deleted_at);
  const now    = new Date();
  if (active.some((j) => j.status === 'published' && j.published_at && new Date(j.published_at) > now))
    return 1;
  if (active.some((j) => j.status === 'published' && (!j.published_at || new Date(j.published_at) <= now)))
    return 2;
  if (active.some((j) => j.status === 'draft'))
    return 3;
  return active.length > 0 ? 5 : 4;
}

export const DOT_CLASS: Record<NonNullable<DotColor>, string> = {
  green: 'bg-emerald-500',
  blue:  'bg-blue-500',
};

export const DOT_TITLE: Record<NonNullable<DotColor>, string> = {
  green: '掲載中',
  blue:  '予約公開中',
};
