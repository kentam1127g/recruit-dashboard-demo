// 店舗ドロワー用フェッチのモック action（元システムでの定義場所に合わせてこのパスに置く。
// 各一覧ページの店舗ドロワーはここから import する）。
// 規約（DEMO-DESIGN.md）: 同パス・同名 export・'use server' なし・sleep() で疑似レイテンシ。
// 応募一覧ページ固有の action（fetchGuestForDrawer 等）は応募ページ移植時にこのファイルへ追記する。

import { sleep } from '@/lib/mock/latency';
import { getShop, listJobsByShop, getShopMemoList, isShopFavorited } from '@/lib/mock/store';
import { listApplicationRows, getApplicationRow, updateApplicationStatus } from '@/lib/mock/applications-store';
import { getMockLineGuest } from '@/lib/mock/users';
import { isAdminStatusValue, type AdminStatusValue } from '@/lib/constants/application-status';
import { getCachedAreaDefs } from '@/lib/services/areas';
import { getChildAreaSlug, getAreaBySlug, getRootAreaSlug, resolveShopAreaMatch } from '@/lib/constants/areas';
import type { AdminOption, DrawerShop } from '@/app/admin/types';

/** 店舗の所在地・駅からエリアを判定し、丸め済みの子エリア（表示粒度）に解決する */
async function resolveDrawerShopArea(shop: {
  city: string | null;
  address_line1: string | null;
  station_accesses: { station: string }[];
}): Promise<{ area_slug: string | null; area_name: string | null; area_root_slug: string | null }> {
  const areaDefs = await getCachedAreaDefs();
  const stationNames = shop.station_accesses.map((s) => s.station.trim()).filter(Boolean);
  const match = resolveShopAreaMatch(shop.city ?? '', stationNames, shop.address_line1 ?? '', areaDefs);
  const childSlug = match ? getChildAreaSlug(match.slug, areaDefs) : undefined;
  const child = childSlug ? getAreaBySlug(childSlug, areaDefs) : undefined;
  return {
    area_slug: child?.slug ?? null,
    area_name: child?.name ?? null,
    area_root_slug: child ? (getRootAreaSlug(child.slug, areaDefs) ?? null) : null,
  };
}

export async function fetchShopForDrawer(shopId: string): Promise<DrawerShop | null> {
  await sleep();
  const shop = getShop(shopId);
  if (!shop) return null;

  const area = await resolveDrawerShopArea(shop);
  const jobs = listJobsByShop(shopId).map((j) => ({
    id: j.id,
    title: j.title,
    status: j.status,
    deleted_at: j.deleted_at,
    published_at: j.published_at,
    valid_through: j.valid_through,
  }));

  return {
    id: shop.id,
    name: shop.name,
    postal_code: shop.postal_code,
    prefecture: shop.prefecture,
    city: shop.city,
    address_line1: shop.address_line1,
    address_line2: shop.address_line2,
    tel: shop.tel,
    notification_email: shop.notification_email,
    line_direct_url: shop.line_direct_url,
    map_embed_url: shop.map_embed_url,
    station_accesses: shop.station_accesses.map((s) => ({ ...s, lines: [...s.lines] })),
    access_note: shop.access_note,
    genre_id: shop.genre_id,
    jobs,
    memos: getShopMemoList(shopId),
    favorited: isShopFavorited(shopId),
    ...area,
  };
}

/** 店舗ドロワー（紐づき求人あり）。元シグネチャ互換のため admins も返す（デモでは常に空） */
export async function fetchShopWithAdminsForDrawer(
  shopId: string,
): Promise<{ shop: DrawerShop | null; admins: AdminOption[] }> {
  const shop = await fetchShopForDrawer(shopId);
  return { shop, admins: [] };
}

// ── 応募一覧ページ固有の action（ここから下・応募ページ担当が追記） ──────────

/** ゲストドロワー用データ。
 *  LINE ゲストは line_user_id で束ね（applicationId は null）、
 *  web/tel ゲストは応募単位の表示（applicationId を設定）。元実装と同じ2系統 */
export type GuestDrawerData = {
  name: string | null;
  email: string | null;
  lineUserId: string | null;
  /** web/tel ゲストのみ設定（LINE ゲストは束ね表示のため null） */
  applicationId: string | null;
  /** 同一人物の推定用の参考情報（束ねには使わない・web/tel ゲストのみ） */
  applicantIp: string | null;
  createdAt: string | null;
};

/** ゲストドロワー用フェッチ。param は 'line:<lineUserId>' | 'webguest:<appId>' | 'telguest:<appId>' */
export async function fetchGuestForDrawer(param: string): Promise<GuestDrawerData | null> {
  await sleep();
  if (param.startsWith('line:')) {
    const lineUserId = param.slice(5);
    const guest = getMockLineGuest(lineUserId);
    if (!guest) return null;
    // 同一 LINE ゲストの応募のうち最初の応募日を「応募日」として表示（元実装と同じ）
    const first = listApplicationRows()
      .filter((a) => a.line_user_id === lineUserId)
      .sort((a, b) => a.created_at.localeCompare(b.created_at))[0];
    return {
      name: guest.name,
      email: guest.email,
      lineUserId: guest.lineUserId,
      applicationId: null,
      applicantIp: null,
      createdAt: first?.created_at ?? null,
    };
  }
  if (param.startsWith('webguest:') || param.startsWith('telguest:')) {
    const applicationId = param.slice(param.indexOf(':') + 1);
    const app = getApplicationRow(applicationId);
    if (!app) return null;
    return {
      name: app.name,
      email: app.email,
      lineUserId: null,
      applicationId: app.id,
      applicantIp: app.applicant_ip,
      createdAt: app.created_at,
    };
  }
  return null;
}

export type UpdateApplicationStatusResult =
  | { success: true; status: AdminStatusValue }
  | { success: false; error: string };

/** 応募ステータスの更新（一覧のステータスセルから直接変更する） */
export async function updateApplicationStatusAction(
  applicationId: string,
  status: AdminStatusValue,
): Promise<UpdateApplicationStatusResult> {
  await sleep();
  if (!isAdminStatusValue(status)) {
    return { success: false, error: '無効なステータスです' };
  }
  const updated = updateApplicationStatus(applicationId, status);
  if (!updated) return { success: false, error: '応募が見つかりません' };
  return { success: true, status: updated.status };
}
