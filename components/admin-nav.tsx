import Link from 'next/link';

/**
 * 管理ページ上部の固定バー。
 * デモは認証なしのため、ブランド表示とトップページへの導線のみを持つ。
 */
export function AdminNav() {
  return (
    <div className="fixed top-0 z-50 w-full">
      <nav className="flex h-10 items-center gap-2 bg-ink px-4">
        <Link
          href="/admin"
          className="px-1 text-xs font-semibold tracking-wide text-white transition-colors hover:text-white/80"
        >
          お仕事さがす君 管理ページ
        </Link>
        <span className="rounded bg-white/15 px-1.5 py-0.5 text-3xs font-medium text-white/80">DEMO</span>
        <div className="ml-auto flex items-center gap-4">
          <Link
            href="/admin"
            className="border border-white/20 px-3 py-1 text-xs text-white/70 transition-colors hover:border-white/40 hover:text-white"
          >
            トップページへ →
          </Link>
        </div>
      </nav>
    </div>
  );
}
