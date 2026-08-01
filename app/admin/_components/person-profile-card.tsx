import { AdminLink as Link } from '@/components/admin-link';
import type { ReactNode } from 'react';
import { Mail, MessageCircle } from 'lucide-react';

function formatDate(iso: string | null): string | null {
  if (!iso) return null;
  return new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(iso));
}

type Props = {
  name?: string | null;
  nameHref?: string | null;
  nameContent?: ReactNode;
  lastActive?: string | null;
  role?: ReactNode;
  email: string | null;
  lineConnected: boolean;
  registeredAt?: string | null;
  registeredAtLabel?: string;
  footerContent?: ReactNode;
  lineName?: string | null;
  lineSyncedAt?: string | null;
  /** カード枠なし（ドロワー内のフラット表示） */
  frameless?: boolean;
  /** 名前・最終アクセス行を出さない（ドロワーでは上部固定ヘッダーに移動済みのため） */
  hideHeader?: boolean;
};

export function PersonProfileCard({
  name,
  nameHref,
  nameContent,
  lastActive,
  role,
  email,
  lineConnected,
  registeredAt,
  registeredAtLabel = '登録日',
  footerContent,
  lineName,
  lineSyncedAt,
  frameless = false,
  hideHeader = false,
}: Props) {
  return (
    <section className={frameless ? 'space-y-3' : 'card-padded space-y-3'}>
      {!hideHeader && (
      <div>
        <div className="flex items-center gap-2">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            {nameContent ?? (nameHref ? (
              <Link href={nameHref} className="text-xl font-semibold hover:underline">
                {name ?? <span className="text-ink/30">未設定</span>}
              </Link>
            ) : (
              <p className="text-xl font-semibold">
                {name ?? <span className="text-ink/30">未設定</span>}
              </p>
            ))}
            <div className="flex flex-wrap items-center gap-1.5">{role}</div>
          </div>
        </div>
        {lastActive && (
          <p className="mt-0.5 text-xs text-ink/40">（最終アクセス：{formatDate(lastActive)}）</p>
        )}
      </div>
      )}

      <div className={hideHeader ? 'space-y-3' : 'border-t border-ink/10 pt-3 space-y-3'}>
        <div>
          <p className="card-subtitle flex items-center gap-1"><Mail size={18} className="flex-none" />メール</p>
          {email ? (
            <a href={`mailto:${email}`} className="mt-0.5 block break-all text-sm text-ink hover:underline">
              {email}
            </a>
          ) : (
            <p className="mt-0.5 text-sm text-ink/30">未設定</p>
          )}
        </div>

        <div>
          <p className="card-subtitle flex items-center gap-1"><MessageCircle size={18} className="flex-none" />LINE</p>
          <p className="mt-0.5 text-sm">
            {lineConnected
              ? lineName
                ? <><span className="text-[#06C755]">{lineName}</span>{lineSyncedAt && <span className="text-xs text-ink/30">（最終同期：{formatDate(lineSyncedAt)}）</span>}</>
                : <span className="badge border-[#06C755]/30 text-[#06C755]">連携済み</span>
              : <span className="text-ink/30">未連携</span>
            }
          </p>
        </div>

        {footerContent ?? (registeredAt && (
          <div>
            <p className="card-subtitle">{registeredAtLabel}</p>
            <p className="mt-0.5 text-sm">{formatDate(registeredAt)}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
