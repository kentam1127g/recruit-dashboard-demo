'use client';

import { useState, useTransition } from 'react';

function formatMemoDate(iso: string): string {
  return new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(iso));
}

export type MemoEntry = {
  id: string;
  content: string;
  createdByName: string | null;
  createdAt: string;
};

// 追記式メモカードの共通実装（店舗メモ等で共用）。
// onAdd に各対象のモック action を渡す。デモではサーバー再フェッチの代わりに
// action が返した作成済みメモをローカル state に積む（router.refresh は使わない）
export function MemoCardBase({
  initialMemos,
  onAdd,
  frameless = false,
}: {
  initialMemos: MemoEntry[];
  onAdd: (content: string) => Promise<MemoEntry>;
  /** カード枠なし（ドロワー内のフラット表示） */
  frameless?: boolean;
}) {
  const [memos, setMemos] = useState<MemoEntry[]>(initialMemos);
  const [content, setContent] = useState('');
  const [pending, startTransition] = useTransition();

  function handleSubmit() {
    const trimmed = content.trim();
    if (!trimmed) return;
    startTransition(async () => {
      const created = await onAdd(trimmed);
      setMemos((prev) => [created, ...prev]);
      setContent('');
    });
  }

  return (
    // 見出しは一覧カードと同じ「card-header（下罫線つき）」体裁
    <section className={frameless ? 'space-y-3' : 'card'}>
      {frameless ? (
        <h2 className="card-subtitle">メモ</h2>
      ) : (
        <div className="card-header px-4 py-2.5">
          <h2 className="card-title">メモ</h2>
        </div>
      )}

      <div className={frameless ? 'space-y-3' : 'space-y-3 p-4'}>
      {memos.length > 0 && (
        <ul className="space-y-3">
          {memos.map((memo) => (
            <li key={memo.id} className="border-b border-ink/5 pb-3 last:border-0 last:pb-0">
              <p className="whitespace-pre-line text-sm leading-relaxed text-ink">{memo.content}</p>
              <p className="mt-1 text-2xs text-ink/40">
                {memo.createdByName ?? '不明'} · {formatMemoDate(memo.createdAt)}
              </p>
            </li>
          ))}
        </ul>
      )}

      {/* 最後のメモと入力欄の間の罫線はトルツメ */}
      <div className="space-y-2">
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={2}
          placeholder="メモを追記..."
          className="form-input w-full resize-none"
        />
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={pending || !content.trim()}
            className="btn-solid disabled:opacity-40"
          >
            {pending ? '追記中...' : '追記'}
          </button>
        </div>
      </div>
      </div>
    </section>
  );
}
