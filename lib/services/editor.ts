// 求人一覧（/admin/jobs）向けサービスのモック（元は jobs/shops/genres 等の DB クエリ）。
// 同名 export・同シグネチャを維持し、lib/mock/{jobs,shops,staff}.ts から組み立てて返す。
// エリアは店舗の所在地・最寄駅から resolveShopAreaMatch で判定する（DB の shops.area_id 相当）。

import type { SupabaseClient } from '@/lib/supabase/server';
import { listJobs, getShop } from '@/lib/mock/store';
import type { MockShop } from '@/lib/mock/shops';
import { MOCK_STAFF } from '@/lib/mock/staff';
import { SHOP_GENRES } from '@/lib/constants/shop-genres';
import { getCachedAreaDefs } from '@/lib/services/areas';
import { resolveShopAreaMatch } from '@/lib/constants/areas';

export type Genre = {
  id: number;
  slug: string;
  name: string;
};

export type ConditionEditorGroup = {
  id: number;
  slug: string;
  name: string;
  selectionRule: 'single' | 'multi';
  conditions: {
    id: number;
    slug: string;
    label: string;
    selected: boolean;
  }[];
};

/** フリーの PR タグ（元は pr_tags テーブル。一覧ページのタグファセットで使う） */
export type PrTag = {
  id: number;
  name: string;
};

/** ファセット計算・ソート用の軽量型（元の二段クエリ構成のシグネチャを維持） */
export type FacetJob = {
  id: string;
  title: string;
  status: 'draft' | 'published' | 'closed';
  shopId: string;
  shopName: string;
  shopAreaId: number | null;
  shopGenreId: number | null;
  stationNames: string[];
  updatedAt: string;
  publishedAt: string | null;
  validThrough: string | null;
  creatorId: string | null;
  creatorName: string | null;
  conditionIds: number[];
  prTagIds: number[];
};

/** 表示用フルデータ（デモではカウント類も静的モックからここで付与する） */
export type EditableJob = FacetJob & {
  applicationCount: number;
  /** レビュー数（店舗単位） */
  reviewCount: number;
  /** 求職者のお気に入り数（求人単位） */
  favoriteCount: number;
};

// ── 業種（店舗ジャンルと同一カタログ。slug は URL 用の便宜値） ──────────

const GENRE_SLUGS: Record<number, string> = {
  1: 'cafe',
  2: 'restaurant',
  3: 'bar',
  4: 'retail',
};

const GENRES: Genre[] = SHOP_GENRES.map((g) => ({
  id: g.id,
  slug: GENRE_SLUGS[g.id] ?? `genre-${g.id}`,
  name: g.name,
}));

// ── 条件タグカタログ（元は condition_groups / conditions テーブル） ──────

const CONDITION_GROUPS: ConditionEditorGroup[] = [
  {
    id: 1, slug: 'work-style', name: '働き方', selectionRule: 'multi',
    conditions: [
      { id: 101, slug: 'two-days-ok',   label: '週2日〜OK',   selected: false },
      { id: 102, slug: 'flex-shift',    label: 'シフト自由',   selected: false },
      { id: 103, slug: 'weekend-only',  label: '土日のみOK',  selected: false },
      { id: 104, slug: 'short-time',    label: '短時間OK',    selected: false },
    ],
  },
  {
    id: 2, slug: 'benefits', name: '待遇', selectionRule: 'multi',
    conditions: [
      { id: 201, slug: 'commute-paid',  label: '交通費支給',   selected: false },
      { id: 202, slug: 'meal-included', label: 'まかない付き', selected: false },
      { id: 203, slug: 'raise',         label: '昇給あり',     selected: false },
      { id: 204, slug: 'full-time-path', label: '社員登用あり', selected: false },
    ],
  },
  {
    id: 3, slug: 'welcome', name: '歓迎', selectionRule: 'multi',
    conditions: [
      { id: 301, slug: 'no-experience', label: '未経験歓迎',     selected: false },
      { id: 302, slug: 'students',      label: '学生歓迎',       selected: false },
      { id: 303, slug: 'homemakers',    label: '主婦・主夫歓迎', selected: false },
      { id: 304, slug: 'experienced',   label: '経験者優遇',     selected: false },
    ],
  },
];

// ── PR タグカタログ（元は pr_tags テーブル・usage_count 降順） ───────────

const PR_TAGS: PrTag[] = [
  { id: 1, name: '駅チカ' },
  { id: 2, name: '高時給' },
  { id: 3, name: 'オープニングスタッフ' },
  { id: 4, name: '制服貸与' },
  { id: 5, name: 'まかない自慢' },
];

// ── レビュー数（店舗単位の静的モック。元は shop_reviews の集計） ─────────

const SHOP_REVIEW_COUNTS: Record<string, number> = {
  'shop-001': 4,
  'shop-002': 2,
  'shop-003': 5,
  'shop-004': 1,
  'shop-005': 0,
  'shop-006': 3,
  'shop-007': 2,
  'shop-008': 1,
};

// ── 組み立てヘルパー ─────────────────────────────────────────────────

const staffById = new Map(MOCK_STAFF.map((s) => [s.id, s]));

/** 店舗の所在地・最寄駅からエリア id を判定する（元 DB の shops.area_id 相当） */
async function resolveShopAreaId(shop: MockShop): Promise<number | null> {
  const areaDefs = await getCachedAreaDefs();
  const stationNames = shop.station_accesses.map((s) => s.station.trim()).filter(Boolean);
  const match = resolveShopAreaMatch(shop.city ?? '', stationNames, shop.address_line1 ?? '', areaDefs);
  if (!match) return null;
  return areaDefs.find((a) => a.slug === match.slug)?.id ?? null;
}

async function buildFacetJob(job: ReturnType<typeof listJobs>[number]): Promise<FacetJob> {
  const shop = getShop(job.shop_id);
  const creator = staffById.get(job.created_by);
  return {
    id:           job.id,
    title:        job.title,
    status:       job.status,
    shopId:       job.shop_id,
    shopName:     shop?.name ?? '店舗名未設定',
    shopAreaId:   shop ? await resolveShopAreaId(shop) : null,
    shopGenreId:  shop?.genre_id ?? null,
    stationNames: (shop?.station_accesses ?? []).map((a) => a.station).filter(Boolean),
    updatedAt:    job.updated_at,
    publishedAt:  job.published_at,
    validThrough: job.valid_through,
    creatorId:    creator?.id ?? null,
    creatorName:  creator?.name ?? null,
    conditionIds: [...job.condition_ids],
    prTagIds:     [...job.pr_tag_ids],
  };
}

// ── 同名 export（元 lib/services/editor.ts と同シグネチャ） ──────────────

/** ファセット用軽量クエリ（全件・更新日時降順・論理削除除外） */
export async function getFacetJobs(_supabase: SupabaseClient): Promise<FacetJob[]> {
  const jobs = listJobs()
    .filter((j) => j.deleted_at === null)
    .sort((a, b) => (a.updated_at < b.updated_at ? 1 : -1));
  return Promise.all(jobs.map(buildFacetJob));
}

/** 表示用フルデータ（ids に絞り込み。カウント類は静的モックから付与） */
export async function getDisplayJobs(_supabase: SupabaseClient, ids: string[]): Promise<EditableJob[]> {
  if (ids.length === 0) return [];
  const idSet = new Set(ids);
  const jobs = listJobs().filter((j) => idSet.has(j.id));
  return Promise.all(
    jobs.map(async (job) => ({
      ...(await buildFacetJob(job)),
      applicationCount: job.application_count,
      reviewCount:      SHOP_REVIEW_COUNTS[job.shop_id] ?? 0,
      favoriteCount:    job.favorite_count,
    })),
  );
}

/** 業種一覧を取得する */
export async function getGenres(_supabase: SupabaseClient): Promise<Genre[]> {
  return GENRES;
}

/** 条件グループ一覧。jobId が null の場合は全件を selected:false で返す（デモは常に未選択） */
export async function getConditionEditorGroups(
  _supabase: SupabaseClient,
  _jobId: string | null,
): Promise<ConditionEditorGroup[]> {
  return CONDITION_GROUPS.map((g) => ({
    ...g,
    conditions: g.conditions.map((c) => ({ ...c })),
  }));
}

/** PR タグ一覧（元は jobs-data.tsx が pr_tags テーブルを inline クエリしていた分の置き換え） */
export async function getPrTags(): Promise<PrTag[]> {
  return PR_TAGS.map((t) => ({ ...t }));
}
