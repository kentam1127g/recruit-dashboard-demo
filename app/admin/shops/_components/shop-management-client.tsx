'use client';

import { useEffect, useState } from 'react';
import { Drawer } from '@/components/ui/drawer';
import { EmptyState } from '@/components/ui/empty-state';
import { ShopDrawerContent, ShopDrawerDetailButton, ShopDrawerTitle, type DrawerShop } from './shop-drawer-content';
import { ShopTable } from './shop-table';
import { fetchShopForDrawer } from '@/app/admin/applications/actions';
import type { ShopRow, SortCol, SortDir } from './shop-table';

type Props = {
  shops:        ShopRow[];
  sortCol:      SortCol;
  sortDir:      SortDir;
  onSort:       (col: SortCol) => void;
  /** 閲覧者のお気に入り店舗 ID（★カラム用） */
  favoriteShopIds: string[];
  /** ドロワーで店舗を保存したとき、一覧行の表示（店舗名）へライブ反映する */
  onShopSaved?: (shopId: string, patch: { name: string }) => void;
};

/**
 * 店舗一覧テーブル + 店舗ドロワー。
 * 開閉はローカル状態（URL を変えない＝一覧の再フェッチを発生させない）。
 * データは開くたびに取得し、閉じたら破棄する（一覧の行にドロワー用カラムを載せない）。
 */
export function ShopManagementClient({
  shops,
  sortCol,
  sortDir,
  onSort,
  favoriteShopIds,
  onShopSaved,
}: Props) {
  const [activeShopId, setActiveShopId] = useState<string | null>(null);
  const [shop, setShop]                 = useState<DrawerShop | null>(null);
  const [isLoading, setIsLoading]       = useState(false);

  useEffect(() => {
    if (!activeShopId) {
      // 閉じるアニメーション中も表示を保持するため、ここでは破棄しない（次回開時にリセット）
      setIsLoading(false);
      return;
    }
    let ignore = false;
    setShop(null);
    setIsLoading(true);
    void fetchShopForDrawer(activeShopId)
      .then((data) => {
        if (!ignore) {
          setShop(data);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (!ignore) setIsLoading(false);
      });
    return () => { ignore = true; };
  }, [activeShopId]);

  return (
    <>
      {shops.length === 0 ? (
        <EmptyState message="条件に一致する店舗がありません" />
      ) : (
        <ShopTable
          shops={shops}
          sortCol={sortCol}
          sortDir={sortDir}
          onSort={onSort}
          onSelectShop={setActiveShopId}
          openShopId={activeShopId}
          favoriteShopIds={favoriteShopIds}
        />
      )}

      <Drawer
        activeId={activeShopId}
        onClose={() => setActiveShopId(null)}
        title={shop ? <ShopDrawerTitle shop={shop} /> : (isLoading ? '読み込み中…' : '店舗詳細')}
        headerAction={shop ? <ShopDrawerDetailButton shop={shop} /> : undefined}
      >
        {isLoading ? (
          <div className="p-6 text-sm text-ink/40">読み込み中…</div>
        ) : shop ? (
          <ShopDrawerContent
            key={activeShopId}
            shop={shop}
            onShopSaved={(patch) => {
              // ドロワータイトル + 一覧行の両方へライブ反映
              setShop((prev) => prev ? { ...prev, ...patch } : prev);
              onShopSaved?.(shop.id, patch);
            }}
          />
        ) : (
          <div className="p-6 text-sm text-ink/40">情報が見つかりません</div>
        )}
      </Drawer>
    </>
  );
}
