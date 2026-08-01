// 店舗ドロワー/フォームの書き込み系モック action。
// 規約（DEMO-DESIGN.md）: 元と同パス・同名 export を維持しつつ 'use server' を外した
// プレーン async 関数。sleep() で疑似レイテンシを挟み、書き込みは lib/mock/store.ts へ行う。

import { sleep } from '@/lib/mock/latency';
import { getShop, updateShop, appendShopMemo, toggleShopFavorite } from '@/lib/mock/store';
import { getCachedAreaDefs, type AreaDefWithId } from '@/lib/services/areas';
import { normalizeNotificationEmails } from '@/lib/utils/notification-emails';
import type { ShopFieldValues } from '@/app/admin/shops/_components/shop-fields';
import type { ShopMemo } from '@/lib/services/shop-memos';

export type SaveResult = { success: true } | { success: false; error: string };

/** 店舗フォーム（クライアント）向けにエリア定義を返す */
export async function fetchAreaDefsAction(): Promise<AreaDefWithId[]> {
  await sleep();
  return getCachedAreaDefs();
}

export async function saveShop(
  shopId: string,
  input: ShopFieldValues,
  opts: {
    /** 連絡先項目（tel/メール/LINE）を更新に含めない（詳細ページの専用フォーム用の名残。デモでは通常 false） */
    skipContactFields?: boolean;
  } = {},
): Promise<SaveResult> {
  await sleep();

  const mapUrl = input.map_embed_url.trim() || null;
  if (mapUrl && !mapUrl.startsWith('https://')) {
    return { success: false, error: 'マップURL は https:// から始めてください。' };
  }

  // 連絡先の検証は書き込むときだけ行う（skip 時は隠れた値でエラーにしない）
  let contactUpdate: { tel?: string | null; notification_email?: string | null; line_direct_url?: string | null } = {};
  if (!opts.skipContactFields) {
    const lineUrl = input.line_direct_url.trim() || null;
    if (lineUrl && !lineUrl.startsWith('https://')) {
      return { success: false, error: 'LINE URL は https:// から始めてください。' };
    }
    // カンマ/改行区切りの複数アドレスを正規化（保存形式は「a@x.com, b@y.com」）
    const emails = normalizeNotificationEmails(input.notification_email);
    if (emails.error) return { success: false, error: emails.error };
    contactUpdate = {
      tel:                input.tel.trim() || null,
      notification_email: emails.value,
      line_direct_url:    lineUrl,
    };
  }

  const updated = updateShop(shopId, {
    name:             input.name.trim() || '',
    postal_code:      input.postal_code.trim() || null,
    prefecture:       input.prefecture.trim() || null,
    city:             input.city.trim() || null,
    address_line1:    input.address_line1.trim() || null,
    address_line2:    input.address_line2.trim() || null,
    ...contactUpdate,
    map_embed_url:    mapUrl,
    station_accesses: input.station_accesses.filter((s) => s.station.trim()),
    access_note:      input.access_note.trim() || null,
    genre_id:         input.genreId ?? null,
  });

  if (!updated) return { success: false, error: '店舗が見つかりません。' };
  return { success: true };
}

/** 店舗メモを追記する。デモでは作成されたメモを返し、呼び出し側がローカル state に反映する */
export async function addShopMemoAction(shopId: string, content: string): Promise<ShopMemo> {
  await sleep();
  const trimmed = content.trim();
  if (!trimmed) throw new Error('メモ内容を入力してください');
  if (!getShop(shopId)) throw new Error('店舗が見つかりません');
  return appendShopMemo(shopId, trimmed);
}

/** 店舗お気に入り（スタッフのウォッチ）のトグル。戻り値は変更後の状態 */
export async function toggleShopFavoriteAction(shopId: string): Promise<{ favorited: boolean }> {
  await sleep();
  if (!getShop(shopId)) throw new Error('店舗が見つかりません');
  return { favorited: toggleShopFavorite(shopId) };
}
