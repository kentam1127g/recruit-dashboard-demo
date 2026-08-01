import { MapPin, AlertTriangle } from 'lucide-react';
import { getAreaBySlug, AREAS, type AreaDef } from '@/lib/constants/areas';

function getRootSlug(slug: string, areaData: AreaDef[]): string {
  let area = getAreaBySlug(slug, areaData);
  while (area && area.parentSlugs.length > 0) {
    area = getAreaBySlug(area.parentSlugs[0], areaData);
  }
  return area?.slug ?? '';
}

function isGrandchild(slug: string, areaData: AreaDef[]): boolean {
  const area = getAreaBySlug(slug, areaData);
  if (!area || area.parentSlugs.length === 0) return false;
  const parent = getAreaBySlug(area.parentSlugs[0], areaData);
  return !!parent && parent.parentSlugs.length > 0;
}

// 親エリア（地域）ごとの色。エリア名バッジと管理画面のエリア設定タブで共用する
export const AREA_ROOT_COLOR: Record<string, { bg: string; text: string }> = {
  'tokyo-23':   { bg: '#eddbf0', text: '#6e1396' },
  'tokyo-west': { bg: '#ded6ff', text: '#4313b4' },
  'kanagawa':   { bg: '#e0f6ff', text: '#0284ca' },
  'saitama':    { bg: '#E8F5E9', text: '#2E7D32' },
  'chiba':      { bg: '#FFF3E0', text: '#E65100' },
};
export const AREA_FALLBACK_COLOR = { bg: '#E0F2FE', text: '#0284C7' };
const ROOT_COLOR = AREA_ROOT_COLOR;
const FALLBACK_COLOR = AREA_FALLBACK_COLOR;

type Props = {
  slug: string;
  name?: string;
  className?: string;
  omitSuffix?: boolean;
  /**
   * DB のエリア定義（getCachedAreaDefs / fetchAreaDefsAction の結果）。
   * 渡すと色（ルート遡り）と孫判定を DB 基準で解決する。
   * ⚠️ 未指定時は静的 AREAS フォールバック — エリア設定ページで追加・変更したエリアは
   * 静的定数に存在しないため色・アイコンが狂う。rootSlug / grand の事前解決値を渡すか
   * areaDefs を渡すこと。
   */
  areaDefs?: AreaDef[];
  /** 呼び出し元でルートまで解決済みの場合の直接指定（色のキー。areaDefs より優先） */
  rootSlug?: string;
  /** 孫エリア表示（ドット）かの直接指定。丸め済み子エリアの表示箇所は false を渡す */
  grand?: boolean;
};

/** エリア未割り当ての警告バッジ（2026-07-30）。AreaBadge と同形状の角丸・赤背景に白文字。
 *  店舗一覧のエリアカラム・店舗フォームの所在地見出し右などで共用する */
export function AreaNoneBadge({ className }: { className?: string }) {
  return (
    <span className={['inline-flex min-w-0 items-center gap-0.5 rounded bg-red-500 px-1.5 py-0.5 text-xs font-medium text-white', className].filter(Boolean).join(' ')}>
      <AlertTriangle size={10} strokeWidth={2.5} className="shrink-0" />
      <span className="min-w-0 truncate">なし</span>
    </span>
  );
}

/** エリア判定・定義の読み込み中を示すスケルトン（2026-07-30）。
 *  未判定の間に AreaNoneBadge を誤表示しないためのプレースホルダー。
 *  ドットは時間差の pulse でタイピングインジケーター風に波打たせる */
export function AreaBadgeSkeleton({ className }: { className?: string }) {
  return (
    <span className={['inline-flex items-center gap-1 rounded bg-ink/10 px-2 py-0.5 text-xs font-medium leading-none text-ink/40', className].filter(Boolean).join(' ')}>
      {/* テキスト入りバッジと同じ行高を確保する不可視スペーサー（幅ゼロ・高さのみ寄与） */}
      <span className="invisible w-0 overflow-hidden">エ</span>
      {[0, 250, 500].map((delay) => (
        <span
          key={delay}
          className="inline-block h-1 w-1 animate-pulse rounded-full bg-current"
          style={{ animationDelay: `${delay}ms`, animationDuration: '1.1s' }}
        />
      ))}
    </span>
  );
}

export function AreaBadge({ slug, name, className, omitSuffix, areaDefs, rootSlug, grand }: Props) {
  const defs = areaDefs ?? AREAS;
  const area = getAreaBySlug(slug, defs);
  const rawName = name ?? area?.name ?? slug;
  const displayName = omitSuffix ? rawName.replace(/エリア$/, '') : rawName;
  const colors = ROOT_COLOR[rootSlug ?? getRootSlug(slug, defs)] ?? FALLBACK_COLOR;
  const isGrand = grand ?? isGrandchild(slug, defs);

  return (
    <span
      style={{ backgroundColor: colors.bg, color: colors.text }}
      className={['inline-flex min-w-0 items-center gap-0.5 rounded px-1.5 py-0.5 text-xs font-medium', className].filter(Boolean).join(' ')}
    >
      {isGrand
        ? <span className="inline-block h-1 w-1 shrink-0 rounded-full bg-current" />
        : <MapPin size={10} strokeWidth={2.5} className="shrink-0" />
      }
      <span className="min-w-0 truncate">{displayName}</span>
    </span>
  );
}
