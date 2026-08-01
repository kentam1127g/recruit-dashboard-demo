'use client';

import { MemoCardBase } from '@/app/admin/_components/user-memo-card';
import { addShopMemoAction } from '@/app/admin/shops/[id]/actions';
import type { ShopMemo } from '@/lib/services/shop-memos';

/** 店舗の運営メモ（追記式・見出し「メモ」） */
export function ShopMemoCard({
  shopId,
  initialMemos,
  frameless,
}: {
  shopId: string;
  initialMemos: ShopMemo[];
  frameless?: boolean;
}) {
  return (
    <MemoCardBase
      initialMemos={initialMemos}
      onAdd={(content) => addShopMemoAction(shopId, content)}
      frameless={frameless}
    />
  );
}
