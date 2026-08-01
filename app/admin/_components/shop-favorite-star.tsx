'use client';

import { useEffect, useState, useTransition } from 'react';
import { Star } from 'lucide-react';
import { toggleShopFavoriteAction } from '@/app/admin/shops/[id]/actions';

// ── 画面内の全お気に入り表示（テーブル★セル・ドロワー/詳細のボタン）を同期させる
//    軽量イベントバス。初期値は各コンポーネントがサーバー props から持ち
//    （SSR 表示を保つ）、トグルの変化だけをここで全購読者へ配信する。
//    drawer.tsx の blockedFlashListeners と同じ登録式パターン
type FavChangeListener = (shopId: string, favorited: boolean) => void;
const favChangeListeners = new Set<FavChangeListener>();
function subscribeFavoriteChange(listener: FavChangeListener): () => void {
  favChangeListeners.add(listener);
  return () => { favChangeListeners.delete(listener); };
}
function emitFavoriteChange(shopId: string, favorited: boolean) {
  for (const l of favChangeListeners) l(shopId, favorited);
}

// 店舗単位の連打ガード。応答が返る前の再トグルを無視することで、
// 並行リクエストの応答が逆順で届いて UI と DB が食い違う事故を防ぐ。
// モジュールレベルなので★セル・お気に入りボタンのどちらから押しても一律に効く
const inFlightShopIds = new Set<string>();

/** トグルの共通実装: 楽観反映（emit）→ サーバー結果で確定 → 失敗時ロールバック。
 *  emit は自分自身も購読しているため、呼び出し元の setState は不要 */
function runToggle(shopId: string, wasFavorited: boolean) {
  if (inFlightShopIds.has(shopId)) return;
  inFlightShopIds.add(shopId);
  emitFavoriteChange(shopId, !wasFavorited);
  void toggleShopFavoriteAction(shopId)
    .then((result) => emitFavoriteChange(shopId, result.favorited))
    .catch(() => emitFavoriteChange(shopId, wasFavorited))
    .finally(() => { inFlightShopIds.delete(shopId); });
}

/** テーブル用のお気に入り状態。同一店舗の複数行・他コンポーネント（ドロワーのボタン等）と
 *  イベントバス経由でリアルタイム同期する */
export function useShopFavorites(initialIds: string[]) {
  const [favIds, setFavIds] = useState<Set<string>>(() => new Set(initialIds));

  useEffect(() => subscribeFavoriteChange((shopId, favorited) => {
    setFavIds((prev) => {
      if (prev.has(shopId) === favorited) return prev;
      const next = new Set(prev);
      if (favorited) next.add(shopId); else next.delete(shopId);
      return next;
    });
  }), []);

  function toggle(shopId: string) {
    runToggle(shopId, favIds.has(shopId));
  }

  return { favIds, toggle };
}

/** 一覧テーブルの極小★セル（店舗名カラムの左・カラム名は空欄）。
 *  お気に入り済み=★（amber 塗り）常時表示／未登録=行ホバーで☆（薄グレー）→ クリックで★。
 *  行クリック（選択）と干渉しないよう stopPropagation する。tr に group/row を付けること */
export function ShopFavoriteStarCell({ shopId, favorited, onToggle }: {
  shopId: string;
  favorited: boolean;
  onToggle: (shopId: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); onToggle(shopId); }}
      aria-pressed={favorited}
      aria-label={favorited ? 'お気に入りを解除' : 'お気に入りに追加'}
      className="flex size-5 items-center justify-center rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30"
    >
      <Star
        size={12}
        strokeWidth={2}
        className={favorited
          ? 'fill-amber-400 text-amber-400'
          : 'text-ink/30 opacity-0 transition-opacity hover:text-amber-400 group-hover/row:opacity-100 group-focus-within/row:opacity-100'}
      />
    </button>
  );
}

/** 店舗お気に入りのトグルボタン（☆お気に入り ⇄ ★お気に入り）。
 *  体裁はヘッダーの .btn（px-3 py-1.5 text-xs）と揃え、ドロワーヘッダーで使う。
 *  テーブルの★セルとイベントバスでリアルタイム同期する */
export function ShopFavoriteButton({ shopId, initialFavorited }: {
  shopId: string;
  initialFavorited: boolean;
}) {
  const [favorited, setFavorited] = useState(initialFavorited);
  const [pending, start] = useTransition();

  useEffect(() => subscribeFavoriteChange((id, fav) => {
    if (id === shopId) setFavorited(fav);
  }), [shopId]);

  function toggle() {
    if (pending) return;
    start(() => runToggle(shopId, favorited));
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={favorited}
      className="btn flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap px-3 py-1.5 text-xs"
    >
      <Star
        size={13}
        strokeWidth={2}
        className={`-ml-0.5 shrink-0 transition-colors ${favorited ? 'fill-amber-400 text-amber-400' : 'text-ink/40'}`}
      />
      お気に入り
    </button>
  );
}

/** 表示専用の小さな★（応募一覧・担当店舗・ピッカー・サジェスト等で店舗名の頭に置く） */
export function FavShopStar({ className = '' }: { className?: string }) {
  return (
    <Star
      size={11}
      strokeWidth={2}
      aria-label="お気に入り店舗"
      className={`shrink-0 fill-amber-400 text-amber-400 ${className}`.trim()}
    />
  );
}
