'use client';

// 有効/無効の切替トグル（元は components/ui/toggle-switch.tsx の共通コンポーネント）。
// デモ基盤に未移植のため、エリア管理ページ配下にローカル移植した（verbatim）。

import { Loader2 } from 'lucide-react';

type Props = {
  checked: boolean;
  onChange?: () => void;
  /** 切り替え中（モック action 実行中）。スピナーを表示し操作を無効化する */
  loading?: boolean;
  disabled?: boolean;
  /** 状態表示のみ（常時 ON の項目など）。見た目は通常のまま切替不可・not-allowed カーソル */
  readOnly?: boolean;
  'aria-label'?: string;
};

/** 有効/無効の切替トグル（admin の状態カラム用）。loading 中はノブ内にスピナーを表示する */
export function ToggleSwitch({ checked, onChange, loading = false, disabled = false, readOnly = false, 'aria-label': ariaLabel }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      aria-readonly={readOnly || undefined}
      disabled={disabled || loading}
      onClick={readOnly ? undefined : onChange}
      className={[
        'relative inline-flex h-[18px] w-[34px] shrink-0 items-center rounded-full align-middle transition-colors',
        checked ? 'bg-emerald-500' : 'bg-ink/20',
        readOnly ? 'cursor-not-allowed' : loading ? 'cursor-wait' : disabled ? 'cursor-not-allowed opacity-50' : 'hover:opacity-90',
      ].join(' ')}
    >
      <span
        className={[
          'flex h-[14px] w-[14px] items-center justify-center rounded-full bg-white shadow-sm transition-transform',
          checked ? 'translate-x-[18px]' : 'translate-x-[2px]',
        ].join(' ')}
      >
        {loading && <Loader2 size={9} strokeWidth={2.5} className="animate-spin text-ink/50" />}
      </span>
    </button>
  );
}
