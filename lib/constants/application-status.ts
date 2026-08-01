/**
 * 応募ステータスの表示定義（デモ縮退版）。
 * 派生ステータスは持たず、applications.status の5値をそのまま表示する。
 */

export const ADMIN_STATUS_OPTIONS = [
  {
    value:  'new',
    label:  '新着応募',
    bg:     'bg-blue-50',
    text:   'text-blue-700',
    border: 'border-blue-200',
  },
  {
    value:  'contacted',
    label:  '連絡済み',
    bg:     'bg-amber-50',
    text:   'text-amber-700',
    border: 'border-amber-200',
  },
  {
    value:  'interviewed',
    label:  '面接済み',
    bg:     'bg-purple-50',
    text:   'text-purple-700',
    border: 'border-purple-200',
  },
  {
    value:  'hired',
    label:  '採用',
    bg:     'bg-emerald-50',
    text:   'text-emerald-700',
    border: 'border-emerald-200',
  },
  {
    value:  'rejected',
    label:  '見送り',
    bg:     'bg-gray-50',
    text:   'text-gray-500',
    border: 'border-gray-200',
  },
] as const;

export type AdminStatusValue = (typeof ADMIN_STATUS_OPTIONS)[number]['value'];

/** 読み取り表示ラベル */
export const ADMIN_STATUS_LABEL: Record<AdminStatusValue, string> = {
  new:         '新着応募',
  contacted:   '連絡済み',
  interviewed: '面接済み',
  hired:       '採用',
  rejected:    '見送り',
};

export function isAdminStatusValue(value: string): value is AdminStatusValue {
  return ADMIN_STATUS_OPTIONS.some((o) => o.value === value);
}
