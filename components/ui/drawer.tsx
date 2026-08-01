'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight } from 'lucide-react';

// ドロワー内フォームの未保存変更ガード（登録式）。
// フォーム側（ShopForm 等）が dirty 取得関数を登録し、閉じる操作（[>]・Esc）時に未保存変更が
// あれば閉じるのをブロックして onBlockedClose を呼ぶ（フォーム側で警告文を赤くフラッシュさせる。
// confirm ダイアログは廃止済み）
export type DrawerFormGuard = {
  isDirty: () => boolean;
  /** 未保存のため閉じるがブロックされたときに呼ばれる（注意喚起の演出用） */
  onBlockedClose?: () => void;
  /** 変更を破棄して基準値へ戻す（Esc 2回目のキャンセル動作。フォームのキャンセルボタンと同じ） */
  discard?: () => void;
  /** 変更のたびに増えるカウンター。Esc 警告後に再編集が入ったかの判定に使う（警告リセット） */
  changeRevision?: () => number;
};
const formGuards = new Set<DrawerFormGuard>();
export function registerDrawerDirtyCheck(guard: DrawerFormGuard): () => void {
  formGuards.add(guard);
  return () => { formGuards.delete(guard); };
}

// ブロック時の注意喚起: 開いている Drawer パネルの縁を赤く光らせる。
// Drawer 本体がリスナー登録し edgeFlash を発火する
const blockedFlashListeners = new Set<() => void>();
function notifyDrawerBlocked(dirtyGuards: DrawerFormGuard[]) {
  for (const g of dirtyGuards) g.onBlockedClose?.();
  for (const l of blockedFlashListeners) l();
}

/** 未保存のドロワーフォームがあれば警告（縁の赤フラッシュ）を出して true を返す。
 *  ドロワーを開く・切り替えるトリガー（DrawerLink 等）は、これが true のとき操作を中止する */
export function flashIfDrawerFormDirty(): boolean {
  const dirtyGuards = [...formGuards].filter((g) => g.isDirty());
  if (dirtyGuards.length === 0) return false;
  notifyDrawerBlocked(dirtyGuards);
  return true;
}

// 開閉はローカル状態で管理する（URL クエリ駆動ではない。閉じても遷移せず onClose だけ呼ぶ）
type Props = {
  activeId:   string | null;
  /** 文字列のほか、エリアチップ+店舗名などの ReactNode も渡せる */
  title?:     React.ReactNode;
  /** 上部固定ヘッダー右端（[>] の反対側）に置くアクション（お気に入りボタン等） */
  headerAction?: React.ReactNode;
  onClose?:   () => void;
  children:   React.ReactNode;
};

export function Drawer({ activeId, title = '編集', headerAction, onClose, children }: Props) {
  const [open, setOpen]   = useState(false);
  const [mounted, setMounted] = useState(false);
  // 一度でも開いたら true にして、閉じるアニメーション中も children を保持する
  const [hasOpened, setHasOpened] = useState(false);
  // 未保存ブロック時の縁フラッシュ（>0 の間 パネルの縁を赤く光らせる。値の増加で再トリガー）
  const [edgeFlash, setEdgeFlash] = useState(0);
  // Esc 3段階（①赤警告 → ②破棄 → ③閉じる）の警告済み状態。
  // 値は警告を出した時点の変更リビジョン合計。再編集が入るとリビジョンが進み①へ戻る。null=未警告
  const escWarnedAtRev    = useRef<number | null>(null);
  const prevId            = useRef<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const listener = () => setEdgeFlash((n) => n + 1);
    blockedFlashListeners.add(listener);
    return () => { blockedFlashListeners.delete(listener); };
  }, [open]);

  useEffect(() => {
    if (!edgeFlash) return;
    const timer = setTimeout(() => setEdgeFlash(0), 1000); // drawer-edge-flash の再生時間と同期
    return () => clearTimeout(timer);
  }, [edgeFlash]);

  const close = useCallback(() => {
    const dirtyGuards = [...formGuards].filter((g) => g.isDirty());
    if (dirtyGuards.length > 0) {
      notifyDrawerBlocked(dirtyGuards);
      return;
    }
    onClose?.();
    setOpen(false);
  }, [onClose]);

  useEffect(() => {
    setMounted(true);
  }, []);

  // activeId が変わったときだけ open を更新（SSR では常に false → hydration mismatch なし）
  useEffect(() => {
    if (activeId === prevId.current) return;
    prevId.current = activeId;
    escWarnedAtRev.current = null; // 開閉・内容切り替えで Esc 警告状態をリセット
    setOpen(!!activeId);
  }, [activeId]);

  useEffect(() => {
    if (open) setHasOpened(true);
  }, [open]);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      if (event.isComposing) return; // IME 変換中の Esc（変換取り消し）では発火させない
      // Esc は3段階: ①赤警告 → ②破棄（キャンセル相当）→ ③閉じる。
      // 警告後に再編集が入ったら（変更リビジョンが進んだら）①からやり直す
      const dirtyGuards = [...formGuards].filter((g) => g.isDirty());
      if (dirtyGuards.length > 0) {
        const rev = dirtyGuards.reduce((sum, g) => sum + (g.changeRevision?.() ?? 0), 0);
        if (escWarnedAtRev.current !== rev) {
          // ①（未警告 or 警告後に再編集あり）: 赤警告のみ
          notifyDrawerBlocked(dirtyGuards);
          escWarnedAtRev.current = rev;
          return;
        }
        // ②（警告済み・編集なし）: 破棄。破棄手段を持たないフォームはフラッシュでブロック
        for (const g of dirtyGuards) {
          if (g.discard) g.discard();
        }
        const noDiscard = dirtyGuards.filter((g) => !g.discard);
        if (noDiscard.length > 0) notifyDrawerBlocked(noDiscard);
        escWarnedAtRev.current = null;
        return;
      }
      escWarnedAtRev.current = null;
      close(); // ③
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [close, open]);

  // フォールバックガード: ドロワーが開いていて未保存変更がある間のリンククリック。
  // - 別ドロワーを開くリンク（data-drawer-link）→ 内容が差し替わり編集が消えるため
  //   ブロックして警告文をフラッシュ（ドロワーを閉じる操作と同じ扱い）
  // - 別ページへの遷移（サイドバー・テーブル内リンク等）→ confirm で破棄確認（クライアント遷移は
  //   beforeunload が効かないためここで確認する）
  // 修飾キー・target=_blank の別タブは現画面が残るので許可。
  // capture 段階で preventDefault + stopPropagation するため、Next の Link・React の
  // onClick（DrawerLink の onOpen 含む）双方に届く前に止まる
  useEffect(() => {
    if (!open) return;

    function handleDocumentClick(e: MouseEvent) {
      const anchor = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || anchor.target === '_blank') return;
      const dirtyGuards = [...formGuards].filter((g) => g.isDirty());
      if (dirtyGuards.length === 0) return;

      if (anchor.hasAttribute('data-drawer-link')) {
        e.preventDefault();
        e.stopPropagation();
        // 既に開いている対象自身のリンクは警告なしの no-op（同じ内容が開いたままになるだけで害がない）
        if (!anchor.hasAttribute('data-drawer-active')) notifyDrawerBlocked(dirtyGuards);
        return;
      }

      if (!window.confirm('保存されていない変更があります。破棄してページを移動しますか？')) {
        e.preventDefault();
        e.stopPropagation();
      }
    }

    document.addEventListener('click', handleDocumentClick, true);
    return () => document.removeEventListener('click', handleDocumentClick, true);
  }, [open]);

  if (!mounted) return null;

  return createPortal(
    <>
      {/* ドロワーパネル */}
      <div
        // admin-scope: body へのポータルで admin レイアウトのフォントスケール外に出るため、
        // ここで再付与して一覧ページと文字サイズを揃える
        className={[
          'admin-scope fixed right-0 top-0 bottom-0 z-[60] flex h-screen max-h-screen w-full flex-col bg-white shadow-2xl',
          'transition-transform duration-300 ease-in-out sm:w-[780px]',
          open ? 'translate-x-0' : 'translate-x-full',
        ].join(' ')}
        style={{ top: 0, bottom: 0 }}
        role="dialog"
        aria-modal="false"
      >
        <div className="flex shrink-0 items-center gap-3 border-b border-ink/10 px-4 py-3">
          {/* 閉じるはヘッダー左端の縦長 [>] ボタン（パネルを右へ戻すメタファー） */}
          <button
            type="button"
            onClick={close}
            className="btn flex w-[24px] shrink-0 cursor-pointer items-center justify-center self-stretch px-0"
            aria-label="閉じる"
          >
            <ChevronRight size={16} strokeWidth={2} />
          </button>
          <div className="min-w-0 flex-1">
            {/* truncate: 長い表示名で複数行に折り返してヘッダーが伸びないよう1行省略 */}
            <div className="truncate text-sm font-semibold text-ink">{title}</div>
          </div>
          {headerAction && (
            <div className="flex shrink-0 items-center gap-2">
              {headerAction}
            </div>
          )}
        </div>

        {/* activeId ベースでマウント → アニメーション開始時にコンテンツが存在する。
            admin-list-page: 一覧ページと同じ 15px スケール（.admin-scope 配下の子として付与） */}
        <div className="admin-list-page flex-1 overflow-y-auto">
          {hasOpened && children}
        </div>

        {/* 未保存ブロックの注意喚起: パネルの縁を赤くふわっと光らせるオーバーレイ（クリック透過）。
            ぼかした inset シャドウ+opacity のイーズで、点灯も消灯も柔らかく。
            key で再マウントして連続ブロック時もアニメーションを再生し直す */}
        {edgeFlash > 0 && (
          <div
            key={edgeFlash}
            className="pointer-events-none absolute inset-0 z-[80]"
            style={{
              boxShadow: 'inset 0 0 14px 3px rgba(239, 68, 68, 0.5)',
              animation: 'drawer-edge-flash 1s ease-in-out forwards',
            }}
          />
        )}
      </div>
    </>,
    document.body,
  );
}
