'use client';

import type { MouseEvent, ReactNode } from 'react';
import { AdminLink as Link } from '@/components/admin-link';
import { flashIfDrawerFormDirty } from '@/components/ui/drawer';

/** テーブル内のドロワー起点リンク共通。クリックでドロワーを開く。
 *  デモでは詳細ページが無いため、元実装の「修飾キー付きクリックで href（詳細ページ）を
 *  別タブで開く」分岐は単純化し、常にドロワーを開く（href はアンカーの体裁用に残す） */
export function DrawerLink({
  href, onOpen, className, title, active, children,
}: {
  href: string;
  onOpen: () => void;
  className?: string;
  title?: string;
  /** この対象のドロワーが既に開いている（同一対象クリック＝完全 no-op・未保存警告も出さない） */
  active?: boolean;
  children: ReactNode;
}) {
  function handleClick(e: MouseEvent<HTMLAnchorElement>) {
    e.stopPropagation(); // 行クリック（選択）に化けない
    e.preventDefault();
    if (active) return; // 既に開いている対象: リフェッチも警告も不要
    // 未保存のドロワーフォームがある間は開閉・切り替えをブロック（drawer.tsx の capture ガードの二重掛け。
    // capture 側が先に止めればここまで届かない・届いた場合もここで確実に止める）
    if (flashIfDrawerFormDirty()) return;
    onOpen();
  }
  return (
    // data-drawer-link: ドロワーの未保存ガード（drawer.tsx）が「別ドロワーを開くリンク＝フラッシュでブロック」と
    // 「別ページへの遷移＝confirm」を区別するための印。
    // data-drawer-active: 開いている対象自身のリンク＝capture ガードでも警告なしの no-op にする印
    <Link
      href={href}
      title={title}
      className={className}
      onClick={handleClick}
      data-drawer-link
      data-drawer-active={active ? '' : undefined}
    >
      {children}
    </Link>
  );
}
