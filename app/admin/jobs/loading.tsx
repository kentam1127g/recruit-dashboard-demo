function S({ w = 'w-full', h = 'h-4' }: { w?: string; h?: string }) {
  return <div className={`${w} ${h} animate-pulse rounded bg-ink/[0.06]`} />;
}

export default function Loading() {
  return (
    <div className="admin-list-page space-y-4">
      {/* 見出し行 */}
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-lg font-semibold">求人一覧</h1>
        <span aria-hidden className="btn-solid invisible w-0 overflow-hidden px-0">＋</span>
      </div>
      {/* AdminFilterBar */}
      <section className="card px-4 py-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <S w="w-4" h="h-3.5" />
            <S w="w-28" h="h-8" />
            <S w="w-24" h="h-8" />
            <S w="w-48" h="h-8" />
            <S w="w-28" h="h-8" />
            <S w="w-28" h="h-5" />
          </div>
          <S w="w-28" h="h-9" />
        </div>
        {/* エリアタグ行 */}
        <div className="flex flex-wrap gap-1.5">
          {['w-20', 'w-20', 'w-16', 'w-14', 'w-12'].map((w, i) => (
            <S key={i} w={w} h="h-5" />
          ))}
        </div>
      </section>

      {/* テーブル 10列: ステータス・エリア・★・店舗名・求人タイトル・お気に入り・応募・レビュー・作成者・更新日時 */}
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[1040px] table-fixed">
          <colgroup>
            <col style={{ width: '76px' }} />
            <col style={{ width: '80px' }} />
            <col style={{ width: '28px' }} />
            <col style={{ width: '240px' }} />
            <col />
            <col style={{ width: '80px' }} />
            <col style={{ width: '60px' }} />
            <col style={{ width: '80px' }} />
            <col style={{ width: '240px' }} />
            <col style={{ width: '96px' }} />
          </colgroup>
          <thead>
            <tr className="border-b border-ink/10">
              <th className="px-2 py-2 text-center"><S w="w-14" h="h-3" /></th>
              <th className="px-2 py-2"><S w="w-10" h="h-3" /></th>
              <th className="px-1 py-2"></th>
              <th className="px-1 py-2"><S w="w-16" h="h-3" /></th>
              <th className="px-2 py-2"><S w="w-24" h="h-3" /></th>
              <th className="px-2 py-2"><S w="w-12" h="h-3" /></th>
              <th className="px-2 py-2"><S w="w-8" h="h-3" /></th>
              <th className="px-2 py-2"><S w="w-12" h="h-3" /></th>
              <th className="px-2 py-2"><S w="w-12" h="h-3" /></th>
              <th className="px-2 py-2"><S w="w-16" h="h-3" /></th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 8 }).map((_, i) => (
              <tr key={i} className="border-b border-ink/8 last:border-0">
                <td className="px-2 py-3 text-center"><S w="w-12" h="h-5" /></td>
                <td className="px-2 py-3"><S w="w-14" h="h-5" /></td>
                <td className="px-1 py-3"></td>
                <td className="px-1 py-3"><S w="w-32" h="h-3.5" /></td>
                <td className="px-2 py-3"><S h="h-3.5" /></td>
                <td className="px-2 py-3 text-center"><S w="w-6" h="h-3.5" /></td>
                <td className="px-2 py-3 text-center"><S w="w-6" h="h-3.5" /></td>
                <td className="px-2 py-3 text-center"><S w="w-6" h="h-3.5" /></td>
                <td className="px-2 py-3"><S w="w-28" h="h-3.5" /></td>
                <td className="px-2 py-3"><S w="w-20" h="h-3.5" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
