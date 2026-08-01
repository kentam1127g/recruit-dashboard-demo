// 求人一覧（/admin/jobs）。静的エクスポートのため、モックデータの組み立てはビルド時に
// このサーバーコンポーネントで行い、絞り込み・検索・ソートはすべてクライアント側
// （JobsData が useSearchParams で処理。useSearchParams 利用のため Suspense で包む）。

import { Suspense } from 'react';
import { createSupabaseServiceClient } from '@/lib/supabase/server';
import { getFacetJobs, getDisplayJobs, getGenres, getConditionEditorGroups, getPrTags } from '@/lib/services/editor';
import { getAreaBySlug, getChildAreaSlug, getRootAreaSlug } from '@/lib/constants/areas';
import { getCachedAreaDefs, type AreaDefWithId } from '@/lib/services/areas';
import { getCachedCreatorOptions } from '@/lib/services/users';
import { JobsData } from './_components/jobs-data';
import type { JobRowItem } from './_components/editor-job-table';
import Loading from './loading';

export default async function EditorPage() {
  const supabase = createSupabaseServiceClient();

  const [facetJobs, genres, conditionGroups, freeTags, creators, areaDefs] = await Promise.all([
    getFacetJobs(supabase),
    getGenres(supabase),
    getConditionEditorGroups(supabase, null),
    getPrTags(),
    getCachedCreatorOptions(),
    getCachedAreaDefs(),
  ]);

  // 表示用フルデータ（デモは全12件。カウント類は静的モックから付与済み）
  const displayJobs = await getDisplayJobs(supabase, facetJobs.map((j) => j.id));

  // エリア列は「丸め済みの子エリア」粒度で表示する（他画面の店舗ドロワーと同じ解決）
  const areaById = new Map<number, AreaDefWithId>(areaDefs.map((a) => [a.id, a]));
  const jobRows: JobRowItem[] = displayJobs.map((j) => {
    const slug      = j.shopAreaId != null ? (areaById.get(j.shopAreaId)?.slug ?? null) : null;
    const childSlug = slug ? getChildAreaSlug(slug, areaDefs) : undefined;
    return {
      ...j,
      areaName:     childSlug ? getAreaBySlug(childSlug, areaDefs)?.name ?? null : null,
      areaSlug:     childSlug ?? null,
      areaRootSlug: childSlug ? (getRootAreaSlug(childSlug, areaDefs) ?? null) : null,
    };
  });

  return (
    <div className="space-y-6">
      <Suspense fallback={<Loading />}>
        <JobsData
          jobs={jobRows}
          genres={genres}
          conditionGroups={conditionGroups}
          freeTags={freeTags}
          creators={creators}
          areaDefs={areaDefs}
        />
      </Suspense>
    </div>
  );
}
