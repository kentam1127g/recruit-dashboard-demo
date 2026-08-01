import type { ReactNode } from 'react';

/** 一覧ページ最上部の見出し行（絞り込みコンテナの上に置く）。
 *  タイトルはサイドバーのメニュー名と揃える。右端に「＋ ○○を追加」等のページレベル操作を配置 */
export function AdminListHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h1 className="text-lg font-semibold">{title}</h1>
      {/* アクションなしのページでも .btn-solid と同じ高さの不可視スペーサーを置き、
          ボタンの有無で見出し行の縦幅が変わらないようにする（幅ゼロ・高さのみ寄与） */}
      {action ?? <span aria-hidden className="btn-solid invisible w-0 overflow-hidden px-0">＋</span>}
    </div>
  );
}
