'use client';

import type React from 'react';

/**
 * 通知メールの複数アドレス入力。
 * Enter で行末に自動でカンマが入り、2行目に次のアドレスを入力できる。
 * 保存側は normalizeNotificationEmails がカンマ/改行の両方を区切りとして解釈する。
 * 初期値は notificationEmailsToDisplay で「1行=1アドレス+行末カンマ」に変換して渡すこと
 */
export function NotificationEmailsInput({
  value, onChange,
}: {
  value: string;
  onChange: (next: string) => void;
}) {
  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const el = e.currentTarget;
    const { selectionStart, selectionEnd } = el;
    // カーソル前の末尾カンマ・空白を整えてから「,改行」を挿入する
    const before = value.slice(0, selectionStart).replace(/[\s,]+$/, '');
    const after = value.slice(selectionEnd);
    if (!before) return; // 空行での Enter は無視
    onChange(`${before},\n${after}`);
    requestAnimationFrame(() => {
      const pos = before.length + 2;
      el.setSelectionRange(pos, pos);
    });
  }

  const rows = Math.min(4, Math.max(1, value.split('\n').length));

  return (
    <textarea
      rows={rows}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={handleKeyDown}
      placeholder="store@example.com"
      aria-label="メールアドレス（改行で複数入力可）"
      className="form-input w-full resize-none"
    />
  );
}
