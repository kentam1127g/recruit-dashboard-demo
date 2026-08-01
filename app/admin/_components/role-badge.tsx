import type React from 'react';
import { Star, Settings } from 'lucide-react';
import { ROLE_LABEL } from '@/lib/constants/roles';

const ROLE_STYLE: Record<string, string> = {
  admin:  'bg-purple-100 text-purple-700',
  editor: 'bg-blue-100 text-blue-700',
};

const ROLE_ICON: Record<string, React.ReactElement> = {
  admin: <Settings size={11} />,
};

export function RoleBadge({ role }: { role: string }) {
  if (role === 'member') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-orange-500 px-2.5 py-0.5 text-xs font-medium text-white">
        <Star size={11} fill="currentColor" />会員
      </span>
    );
  }

  const style = ROLE_STYLE[role] ?? 'bg-ink/10 text-ink/60';
  const icon  = ROLE_ICON[role] ?? null;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${style}`}>
      {icon}{ROLE_LABEL[role] ?? role}
    </span>
  );
}
