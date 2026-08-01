'use client';

import { useEffect, useState } from 'react';
import { Drawer } from '@/components/ui/drawer';
import { ShopDrawerContent, ShopDrawerDetailButton, ShopDrawerTitle, type DrawerShop } from '@/app/admin/shops/_components/shop-drawer-content';
import type { AdminOption } from '@/app/admin/types';
import { fetchShopWithAdminsForDrawer } from '@/app/admin/applications/actions';

type Props = {
  activeShopId: string | null;
  onClose:      () => void;
};

/**
 * 求人一覧の店舗名クリックで開く店舗ドロワー（紐づき求人・メモつき＝他画面の店舗ドロワーと同一構成）。
 * 開閉はローカル状態（URL を変えない＝一覧の再描画を発生させない）。
 * データは開くたびに取得し、閉じたら破棄する。
 */
export function JobListShopDrawer({ activeShopId, onClose }: Props) {
  const [shop, setShop]           = useState<DrawerShop | null>(null);
  const [admins, setAdmins]       = useState<AdminOption[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!activeShopId) {
      // 閉じるアニメーション中も表示を保持するため、ここでは破棄しない（次回開時にリセット）
      setIsLoading(false);
      return;
    }
    let ignore = false;
    setShop(null);
    setAdmins([]);
    setIsLoading(true);
    void fetchShopWithAdminsForDrawer(activeShopId)
      .then(({ shop, admins }) => {
        if (!ignore) {
          setShop(shop);
          setAdmins(admins);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (!ignore) setIsLoading(false);
      });
    return () => { ignore = true; };
  }, [activeShopId]);

  return (
    <Drawer
      activeId={activeShopId}
      onClose={onClose}
      title={shop ? <ShopDrawerTitle shop={shop} /> : (isLoading ? '読み込み中…' : '店舗詳細')}
      headerAction={shop ? <ShopDrawerDetailButton shop={shop} /> : undefined}
    >
      {isLoading ? (
        <div className="p-6 text-sm text-ink/40">読み込み中…</div>
      ) : shop ? (
        <ShopDrawerContent key={activeShopId} shop={shop} admins={admins} onShopSaved={(patch) => setShop((prev) => prev ? { ...prev, ...patch } : prev)} />
      ) : (
        <div className="p-6 text-sm text-ink/40">情報が見つかりません</div>
      )}
    </Drawer>
  );
}
