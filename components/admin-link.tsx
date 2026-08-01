import NextLink from 'next/link';
import type { ComponentProps } from 'react';

/**
 * 管理画面用 Link。admin 配下は「プリフェッチさせない」方針のため
 * prefetch のデフォルトを false にする。admin 配下では next/link を直接使わずこれを使う。
 */
export function AdminLink({ prefetch = false, ...props }: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={prefetch} {...props} />;
}
