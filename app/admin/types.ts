import type { StationAccess } from '@/app/admin/shops/_components/shop-fields';

// ── スタッフ選択肢（元は lib/services/slots.ts に定義。デモではここに集約） ──

export type AdminOption = { id: string; name: string; email: string };

// ── 店舗ドロワー ─────────────────────────────────────────────────────

export type DrawerJob = {
  id: string;
  title: string | null;
  status: 'draft' | 'published' | 'closed';
  deleted_at?: string | null;
  /** EffectiveStatus 導出用（admin/jobs のステータス表示と統一） */
  published_at?: string | null;
  valid_through?: string | null;
};

export type DrawerShop = {
  id: string;
  name: string;
  postal_code: string | null;
  prefecture: string | null;
  city: string | null;
  address_line1: string | null;
  address_line2: string | null;
  tel: string | null;
  notification_email: string | null;
  line_direct_url: string | null;
  map_embed_url: string | null;
  station_accesses: StationAccess[] | null;
  access_note: string | null;
  genre_id: number | null;
  jobs?: DrawerJob[] | null;
  /** 店舗メモ（fetchShopForDrawer が付与） */
  memos?: import('@/lib/services/shop-memos').ShopMemo[];
  /** 丸め済みの子エリア（検索でまとめて表示される粒度）。fetch 系 action が解決する */
  area_slug?: string | null;
  area_name?: string | null;
  /** バッジ配色キー（ルートまで解決済み） */
  area_root_slug?: string | null;
  /** 閲覧中スタッフがこの店舗をお気に入り済みか（fetchShopForDrawer が付与） */
  favorited?: boolean;
};

// ── 店舗テーブル（/admin/shops 一覧） ────────────────────────────────

export type JobRow = {
  id:           string;
  title:        string | null;
  status:       string;
  deleted_at:   string | null;
  published_at: string | null;
};

// 一覧表示に必要な列のみ（ドロワー用の詳細列は開くたびに fetchShopForDrawer で取得する）
export type ShopRow = {
  id:                 string;
  name:               string;
  prefecture:         string | null;
  city:               string | null;
  address_line1:      string | null;
  address_line2:      string | null;
  tel:                string | null;
  notification_email: string | null;
  line_direct_url:    string | null;
  updated_at:         string;
  profiles:           { display_name: string | null } | null;
  jobs:               JobRow[] | null;
  areaNames:          string[];
  areaSlugs:          string[];
  /** areaSlugs と並走するバッジ配色キー（ルートまで解決済み） */
  areaRootSlugs:      (string | null)[];
};
