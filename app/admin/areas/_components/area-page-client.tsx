'use client';

// 元システムでは page.tsx（Server Component）が DB から集計していた処理のクライアント移植。
// 静的エクスポートのためサーバー集計は使えず、lib/mock の店舗・エリア可変ストアから
// クライアント側で同じ集計を行う。エリア設定タブでの変更（モック actions →
// lib/mock/areas-store.ts）を subscribe し、マッピング確認・未割り当てアラートへ
// リアルタイムに再反映する（元システムの revalidatePath 相当）。

import { useMemo, useSyncExternalStore } from 'react';
import {
  getParentAreas,
  getChildAreas,
  getAreaBySlug,
  resolveShopAreaMatch,
  type ShopAreaMatch,
} from '@/lib/constants/areas';
import type { AreaDefWithId } from '@/lib/services/areas';
import { listShops, listJobsByShop } from '@/lib/mock/store';
import {
  subscribeMockAreas,
  getMockAreasVersion,
  getMockAreaDefs,
  getMockAreaRows,
} from '@/lib/mock/areas-store';
import { AreaManagementClient } from './area-management-client';
import type {
  ShopRef,
  AreaMatchType,
  ParentAreaData,
  UnmappedCityData,
  UnmappedStationData,
} from './area-management-client';

// エリア判定・集計に必要な列のみ（店舗詳細はドロワーを開くたびに取得する）
type AreaShop = {
  id: string;
  name: string;
  city: string | null;
  address_line1: string | null;
  station_accesses: { station?: string }[] | null;
  jobs: { status: string; deleted_at: string | null; published_at: string | null }[];
};

function resolveShopAreaInfoFromData(shop: AreaShop, areaData: AreaDefWithId[]): { name: string; matchType: AreaMatchType } {
  const stationNames = ((shop.station_accesses ?? []) as { station: string }[])
    .map((a) => a.station).filter(Boolean);
  const match = resolveShopAreaMatch(shop.city ?? '', stationNames, shop.address_line1 ?? '', areaData);
  if (match) {
    return { name: getAreaBySlug(match.slug, areaData)?.name ?? '', matchType: match.matchType };
  }
  return { name: shop.city || '未分類', matchType: null };
}

function buildAreaPageData() {
  const areaRows = getMockAreaDefs();      // 有効エリアのみ（判定・マッピング確認用）
  const allAreaRows = getMockAreaRows();   // 全行（エリア設定タブ用）

  const allShops: AreaShop[] = listShops().map((shop) => ({
    id: shop.id,
    name: shop.name,
    city: shop.city,
    address_line1: shop.address_line1,
    station_accesses: shop.station_accesses,
    jobs: listJobsByShop(shop.id).map((j) => ({
      status: j.status,
      deleted_at: j.deleted_at,
      published_at: j.published_at,
    })),
  }));

  // 公開判定は他タブ・他ページと同一（予約公開はまだ数えない）。件数がズレないよう共通化
  const now = new Date().toISOString();
  const publishedCount = (shop: AreaShop): number =>
    shop.jobs.filter(
      (j) => j.status === 'published' && !j.deleted_at && (!j.published_at || j.published_at <= now),
    ).length;

  const toShopRef = (shop: AreaShop): ShopRef => ({
    id: shop.id,
    name: shop.name,
    jobCount: publishedCount(shop),
  });

  // ── 各店舗の判定結果を事前計算 ────────────────────────────────
  const shopToMatch = new Map<string, ShopAreaMatch>();
  for (const shop of allShops) {
    const stationNames = ((shop.station_accesses ?? []) as { station: string }[])
      .map((a) => a.station).filter(Boolean);
    const match = resolveShopAreaMatch(shop.city ?? '', stationNames, shop.address_line1 ?? '', areaRows);
    if (match) shopToMatch.set(shop.id, match);
  }

  // ── エリア別の公開求人数（店舗の判定エリアから祖先チェーンへ合算） ──
  // 元システムは shops.area_id（保存済み FK）起点。デモは判定結果 slug → id で代替する
  const idBySlug = new Map(areaRows.map((a) => [a.slug, a.id]));
  const parentById = new Map(allAreaRows.map((a) => [a.id, a.parent_id]));
  const jobCountByAreaId: Record<number, number> = {};
  for (const shop of allShops) {
    const count = publishedCount(shop);
    if (count === 0) continue;
    const matchSlug = shopToMatch.get(shop.id)?.slug;
    let cur: number | null = matchSlug != null ? (idBySlug.get(matchSlug) ?? null) : null;
    const visited = new Set<number>();
    while (cur != null && !visited.has(cur)) {
      visited.add(cur);
      jobCountByAreaId[cur] = (jobCountByAreaId[cur] ?? 0) + count;
      cur = parentById.get(cur) ?? null;
    }
  }

  // ── city → 店舗リスト ──────────────────────────────────────────
  const cityToShops = new Map<string, ShopRef[]>();
  for (const shop of allShops) {
    if (!shop.city) continue;
    const list = cityToShops.get(shop.city) ?? [];
    list.push(toShopRef(shop));
    cityToShops.set(shop.city, list);
  }

  // ── 駅名 → 店舗リスト ──────────────────────────────────────────
  const stationToShops = new Map<string, ShopRef[]>();
  for (const shop of allShops) {
    for (const access of shop.station_accesses ?? []) {
      const stationName = access.station ?? '';
      if (!stationName) continue;
      const list = stationToShops.get(stationName) ?? [];
      if (!list.some((s) => s.id === shop.id)) {
        list.push(toShopRef(shop));
      }
      stationToShops.set(stationName, list);
    }
  }

  // ── townMatch prefix → 店舗リスト ──────────────────────────────
  const townToShops = new Map<string, ShopRef[]>();
  for (const shop of allShops) {
    const addr = shop.address_line1 ?? '';
    if (!addr) continue;
    for (const area of areaRows) {
      for (const prefix of area.townMatch ?? []) {
        if (addr.startsWith(prefix)) {
          const list = townToShops.get(prefix) ?? [];
          if (!list.some((s) => s.id === shop.id)) {
            list.push(toShopRef(shop));
          }
          townToShops.set(prefix, list);
        }
      }
    }
  }

  const winnersOf = (
    refs: ShopRef[] | undefined,
    areaSlug: string,
    type: 'ST' | 'TW' | 'CY',
    value: string,
  ): ShopRef[] =>
    (refs ?? []).filter((ref) => {
      const m = shopToMatch.get(ref.id);
      return m?.slug === areaSlug && m.matchType === type && m.matchedValue === value;
    });

  // ── エリア階層データを整理（親→子→孫の3階層）─────────────────
  const parentAreas: ParentAreaData[] = getParentAreas(areaRows).map((parent) => ({
    slug: parent.slug,
    name: parent.name,
    children: getChildAreas(parent.slug, areaRows).map((child) => {
      const grandchildren = getChildAreas(child.slug, areaRows);
      return {
        slug: child.slug,
        name: child.name,
        isMultiParent: child.parentSlugs.length > 1,
        grandchildren: grandchildren.length > 0
          ? grandchildren.map((gc) => ({
              slug: gc.slug,
              name: gc.name,
              stationMatchItems: (gc.stationMatch ?? []).map((name) => ({
                stationName: name,
                shops: winnersOf(stationToShops.get(name), gc.slug, 'ST', name),
              })),
              townMatchItems: (gc.townMatch ?? []).map((prefix) => ({
                prefix,
                shops: winnersOf(townToShops.get(prefix), gc.slug, 'TW', prefix),
              })),
              cityMatchItems: gc.cityMatch.map((city) => ({
                city,
                shops: winnersOf(cityToShops.get(city), gc.slug, 'CY', city),
              })),
            }))
          : [],
        stationMatchItems: (child.stationMatch ?? []).map((name) => ({
          stationName: name,
          shops: winnersOf(stationToShops.get(name), child.slug, 'ST', name),
        })),
        cityMatchItems: child.cityMatch.map((city) => ({
          city,
          shops: winnersOf(cityToShops.get(city), child.slug, 'CY', city),
        })),
      };
    }),
  }));

  // ── 未割り当て市区町村 ────────────────────────────────────────
  const allCityMatchValues = new Set(areaRows.flatMap((a) => a.cityMatch));
  const unmappedCities: UnmappedCityData[] = [
    ...new Set(allShops.map((s) => s.city).filter(Boolean)),
  ]
    .filter((c) => !allCityMatchValues.has(c!))
    .sort()
    .map((city) => ({
      city: city!,
      shops: (cityToShops.get(city!) ?? []).map((ref) => {
        const shopData = allShops.find((s) => s.id === ref.id);
        const info = shopData ? resolveShopAreaInfoFromData(shopData, areaRows) : null;
        return { ...ref, areaName: info?.name ?? '', areaMatchType: info?.matchType ?? null };
      }),
    }));

  // ── 未割り当て駅名 ────────────────────────────────────────────
  const allStationMatchValues = new Set(areaRows.flatMap((a) => a.stationMatch ?? []));
  const unmappedStations: UnmappedStationData[] = [...stationToShops.entries()]
    .filter(([name]) => !allStationMatchValues.has(name))
    .sort((a, b) => b[1].length - a[1].length)
    .map(([stationName, shopRefs]) => ({
      stationName,
      shops: shopRefs.map((ref) => {
        const shopData = allShops.find((s) => s.id === ref.id);
        const info = shopData ? resolveShopAreaInfoFromData(shopData, areaRows) : null;
        return { ...ref, areaName: info?.name ?? '', areaMatchType: info?.matchType ?? null };
      }),
      suggestedSlug: (() => {
        const slugCount = new Map<string, number>();
        for (const ref of shopRefs) {
          const slug = shopToMatch.get(ref.id)?.slug;
          if (slug) slugCount.set(slug, (slugCount.get(slug) ?? 0) + 1);
        }
        return [...slugCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
      })(),
    }));

  return { parentAreas, unmappedCities, unmappedStations, areaRows, allAreas: allAreaRows, jobCountByAreaId };
}

export function AreaPageClient() {
  // エリア設定タブの変更（モック actions）を購読して全体を再集計する
  const version = useSyncExternalStore(subscribeMockAreas, getMockAreasVersion, getMockAreasVersion);
  const data = useMemo(
    () => buildAreaPageData(),
    // version がストアの変更カウンタ（集計の入力はストアと固定モックのみ）
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [version],
  );

  return (
    <AreaManagementClient
      parentAreas={data.parentAreas}
      unmappedCities={data.unmappedCities}
      unmappedStations={data.unmappedStations}
      areaRows={data.areaRows}
      allAreas={data.allAreas}
      jobCountByAreaId={data.jobCountByAreaId}
    />
  );
}
