'use client';

import { PersonProfileCard } from '@/app/admin/_components/person-profile-card';
import type { GuestDrawerData } from '../actions';

function formatDate(iso: string | null) {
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

export function GuestDrawerContent({ guest }: { guest: GuestDrawerData }) {
  // デモでは詳細ページが無いため、名前のリンク（応募詳細 / LINE ゲスト詳細）は張らない
  return (
    <div className="space-y-4 p-6">
      <PersonProfileCard
        name={guest.name}
        email={guest.email}
        lineConnected={!!guest.lineUserId}
        footerContent={
          <div className="space-y-2">
            <div>
              <p className="card-subtitle">応募日</p>
              <p className="mt-0.5 text-sm">{formatDate(guest.createdAt) ?? '—'}</p>
            </div>
            {guest.applicantIp && (
              <div>
                <p className="card-subtitle">IPアドレス</p>
                <p className="mt-0.5 font-mono text-xs text-ink/50 break-all">{guest.applicantIp}</p>
              </div>
            )}
          </div>
        }
      />
    </div>
  );
}
