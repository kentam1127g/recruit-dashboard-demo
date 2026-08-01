'use client';

import { useEffect, useState, useTransition } from 'react';
import { ADMIN_STATUS_OPTIONS, type AdminStatusValue } from '@/lib/constants/application-status';
import { updateApplicationStatusAction } from '../actions';

/** 一覧のステータスセル用インラインセレクト。
 *  元実装は詳細ページ内の StatusSelect だったが、デモは詳細ページが無いため一覧セルで直接変更する。
 *  楽観反映 → モック action（sleep 込み）の結果で確定・失敗時ロールバック */
export function StatusSelect({
  applicationId,
  value,
  onChanged,
}: {
  applicationId: string;
  value: AdminStatusValue;
  /** 保存成功時に親のステータス state を更新（クライアントフィルタと連動させる） */
  onChanged: (applicationId: string, status: AdminStatusValue) => void;
}) {
  const [display, setDisplay] = useState<AdminStatusValue>(value);
  const [pending, startTransition] = useTransition();

  useEffect(() => setDisplay(value), [value]);

  const opt = ADMIN_STATUS_OPTIONS.find((o) => o.value === display) ?? ADMIN_STATUS_OPTIONS[0];

  function handleChange(next: AdminStatusValue) {
    setDisplay(next); // 楽観反映
    startTransition(async () => {
      const result = await updateApplicationStatusAction(applicationId, next);
      if (result.success) {
        onChanged(applicationId, result.status);
      } else {
        setDisplay(value); // ロールバック
      }
    });
  }

  return (
    <select
      value={display}
      disabled={pending}
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => handleChange(e.target.value as AdminStatusValue)}
      className={[
        'cursor-pointer rounded-full border py-0.5 pl-2 pr-1 text-2xs font-semibold transition-opacity',
        opt.bg, opt.text, opt.border,
        pending ? 'opacity-50' : '',
      ].join(' ')}
    >
      {ADMIN_STATUS_OPTIONS.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}
