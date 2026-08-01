'use client';

import { useState } from 'react';
import { EditorJobTable, type JobRowItem, type SortCol, type SortDir } from './editor-job-table';
import { JobListShopDrawer } from './job-list-shop-drawer';

type Props = {
  jobs:        JobRowItem[];
  sortCol:     SortCol;
  sortDir:     SortDir;
  extraParams: Record<string, string>;
  /** 閲覧者のお気に入り店舗 ID（★カラム用） */
  favoriteShopIds?: string[];
};

/** 求人一覧テーブル + 店舗ドロワー。ドロワー開閉をローカル状態で持ち、URL 変更（＝一覧の再描画）を発生させない */
export function JobsTableWithDrawer({ jobs, sortCol, sortDir, extraParams, favoriteShopIds }: Props) {
  const [activeShopId, setActiveShopId] = useState<string | null>(null);

  return (
    <>
      <EditorJobTable
        jobs={jobs}
        sortCol={sortCol}
        sortDir={sortDir}
        extraParams={extraParams}
        onShopClick={setActiveShopId}
        openShopId={activeShopId}
        favoriteShopIds={favoriteShopIds}
      />
      <JobListShopDrawer activeShopId={activeShopId} onClose={() => setActiveShopId(null)} />
    </>
  );
}
