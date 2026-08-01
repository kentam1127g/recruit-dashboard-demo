'use client';

import { AdminLink as Link } from '@/components/admin-link';
import { usePathname } from 'next/navigation';
import { CircleHelp, House, StickyNote, MailOpen, MonitorCog } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useHelpVisible, useHelpToggle } from '@/app/admin/_components/help-visible-provider';
import { MOCK_VIEWER } from '@/lib/mock/viewer';

type NavItem = {
  href: string;
  label: string;
  isHome?: boolean;
};

type NavGroup = {
  label?: string;
  icon?: LucideIcon;
  items: NavItem[];
};

// デモ4ページ + トップページのみ（存在しないページへのリンクは置かない）
const SIDEBAR_GROUPS: NavGroup[] = [
  {
    items: [{ href: '/admin', label: 'トップページ', isHome: true }],
  },
  {
    label: '原稿管理',
    icon: StickyNote,
    items: [
      { href: '/admin/shops', label: '店舗一覧' },
      { href: '/admin/jobs',  label: '求人一覧' },
    ],
  },
  {
    label: '応募管理',
    icon: MailOpen,
    items: [
      { href: '/admin/applications', label: '応募一覧' },
    ],
  },
  {
    label: 'サイト管理',
    icon: MonitorCog,
    items: [
      { href: '/admin/areas', label: 'エリア' },
    ],
  },
];

export function AdminSidebar() {
  const pathname    = usePathname();
  const helpVisible = useHelpVisible();
  const toggleHelp  = useHelpToggle();

  return (
    // -ml-2 + pl-2: ホームのアクティブ黒背景（-ml-2 で左へ張り出す）が overflow-y-auto の
    // クリップで左端ぶつ切りにならないよう、aside 自体に左余白を持たせて張り出し分を収める
    <aside className="sticky top-16 w-[184px] -ml-2 pl-2 shrink-0 self-start max-h-[calc(100vh-7rem)] overflow-y-auto">
      <nav className="space-y-5">
        {SIDEBAR_GROUPS.map((group, gi) => (
          <div key={gi}>
            {group.label && (
              <p className="mb-2 pr-3 text-sm font-semibold text-ink flex items-center gap-1.5">
                {group.icon && <group.icon size={14} strokeWidth={2} />}
                {group.label}
              </p>
            )}
            <div>
              {group.items.map(({ href, label, isHome }) => {
                const isActive = href === '/admin'
                  ? pathname === '/admin'
                  : pathname.startsWith(href);

                if (isHome) {
                  return (
                    <Link
                      key={href}
                      href={href}
                      className={[
                        '-ml-2 flex items-center gap-1.5 py-1 pl-2 pr-3 text-sm font-semibold transition-colors',
                        isActive
                          ? 'rounded bg-ink text-white'
                          : 'text-ink/40 hover:text-ink',
                      ].join(' ')}
                    >
                      <House size={14} strokeWidth={2} />
                      {label}
                    </Link>
                  );
                }

                return (
                  <div key={href} className="group/item relative">
                    <Link
                      href={href}
                      className={[
                        'flex items-center gap-1 rounded-r border-l-2 pl-2 pr-3 py-1.5 text-xs font-medium transition-colors',
                        isActive
                          ? 'border-ink bg-ink text-white'
                          : 'border-ink/20 text-ink/50 hover:border-ink/50 hover:bg-ink/5 hover:text-ink',
                      ].join(' ')}
                    >
                      <span>{label}</span>
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="mt-6 space-y-3">
        {/* ユーザーカード（固定のデモ管理者） */}
        <div className="card p-3 space-y-2">
          <div>
            <p className="text-sm font-semibold text-ink truncate">{MOCK_VIEWER.displayName}</p>
            <p className="text-2xs text-ink/40 truncate">{MOCK_VIEWER.user.email}</p>
          </div>
          <span className="inline-flex rounded bg-ink/10 px-1.5 py-0.5 text-2xs font-medium text-ink/60">
            管理者（デモ）
          </span>
        </div>

        {/* ヘルプ */}
        <button
          type="button"
          onClick={toggleHelp}
          className={[
            'flex items-center gap-1.5 rounded px-1.5 py-0.5 text-xs transition-colors',
            helpVisible ? 'bg-ink text-white' : 'text-ink/25 hover:text-ink/50',
          ].join(' ')}
        >
          <CircleHelp size={12} />
          ヘルプ {helpVisible ? 'ON' : 'OFF'}
        </button>
      </div>
    </aside>
  );
}
