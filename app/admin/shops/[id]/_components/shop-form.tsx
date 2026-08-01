'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { saveShop } from '../actions';
import { registerDrawerDirtyCheck } from '@/components/ui/drawer';
import { ShopFields } from '@/app/admin/shops/_components/shop-fields';
import { useSaveShortcut } from '@/lib/hooks/use-save-shortcut';
import { notificationEmailsToDisplay } from '@/lib/utils/notification-emails';
import type { ShopFieldValues, StationAccess } from '@/app/admin/shops/_components/shop-fields';

type Props = {
  shopId:             string;
  name:               string;
  postalCode:         string;
  prefecture:         string;
  city:               string;
  addressLine1:       string;
  addressLine2:       string;
  tel:               string;
  notificationEmail: string;
  lineDirectUrl:     string;
  mapEmbedUrl:       string;
  stationAccesses:    StationAccess[];
  accessNote:         string;
  genreId?:           number | null;
  hideContactFields?: boolean;
  /** ドロワー内での利用: 未保存のまま閉じる操作をブロックし、
   *  変更中はドロワー下部にフロート保存バーを表示する */
  inDrawer?:          boolean;
  /** 保存成功時に保存後の値を親へ通知（ドロワータイトルの店舗名ライブ反映用） */
  onSaved?:           (values: ShopFieldValues) => void;
};

// キーをソートした正規化文字列で内容比較する（データ由来の駅アクセスはキー順が
// 入力時と異なることがあるため、素の JSON.stringify では等価でも不一致になりうる）
function stableStringify(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stableStringify).join(',')}]`;
  if (v && typeof v === 'object') {
    return `{${Object.keys(v as Record<string, unknown>).sort()
      .map((k) => `${JSON.stringify(k)}:${stableStringify((v as Record<string, unknown>)[k])}`)
      .join(',')}}`;
  }
  return JSON.stringify(v) ?? 'null';
}
function valuesEqual(a: ShopFieldValues, b: ShopFieldValues): boolean {
  return stableStringify(a) === stableStringify(b);
}

function toValues(p: Omit<Props, 'shopId'>): ShopFieldValues {
  return {
    name:               p.name,
    postal_code:        p.postalCode,
    prefecture:         p.prefecture,
    city:               p.city,
    address_line1:      p.addressLine1,
    address_line2:      p.addressLine2,
    tel:                p.tel,
    // 表示は1行=1アドレス（保存側がカンマ/改行の両区切りを解釈する）
    notification_email: notificationEmailsToDisplay(p.notificationEmail),
    line_direct_url:    p.lineDirectUrl,
    map_embed_url:      p.mapEmbedUrl,
    station_accesses:   p.stationAccesses,
    access_note:        p.accessNote,
    genreId:            p.genreId ?? null,
  };
}

export function ShopForm(props: Props) {
  const { shopId, hideContactFields, inDrawer, onSaved } = props;
  const [values, setValues] = useState<ShopFieldValues>(() => toValues(props));
  const [saved,   setSaved]   = useState(false);
  const [err,     setErr]     = useState('');
  const [pending, start]      = useTransition();
  const [isDirty, setIsDirty] = useState(false);
  // キャンセル（変更を破棄）で戻す基準値: 初期値 or 最後に保存が成功した時点の値
  const baselineRef           = useRef<ShopFieldValues>(toValues(props));
  // ブロック時の警告文ハイライト（>0 の間 赤表示。縁グローと同じ 1 秒で戻す）
  const [flashUnsaved, setFlashUnsaved] = useState(0);
  const formRef               = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!flashUnsaved) return;
    const timer = setTimeout(() => setFlashUnsaved(0), 1000);
    return () => clearTimeout(timer);
  }, [flashUnsaved]);

  useEffect(() => {
    setValues(toValues(props));
    baselineRef.current = toValues(props);
    setSaved(false);
    setErr('');
    setIsDirty(false);
  // shopId が変わったとき（店舗切り替え）のみリセット。
  // props 更新では発火させないことで、編集中の入力（未保存の追加行など）を保持する。
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shopId]);

  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  // ドロワーの閉じる操作（[>]・Esc）を未保存中はブロックする（注意喚起の縁フラッシュは Drawer 側が描画）
  const isDirtyRef = useRef(false);
  const changeRevRef = useRef(0);
  useEffect(() => { isDirtyRef.current = isDirty; }, [isDirty]);
  useEffect(() => {
    if (!inDrawer) return;
    return registerDrawerDirtyCheck({
      isDirty: () => isDirtyRef.current,
      onBlockedClose: () => setFlashUnsaved((n) => n + 1),
      discard: () => handleCancel(),
      changeRevision: () => changeRevRef.current,
    });
  }, [inDrawer]);

  function handleChange(key: keyof ShopFieldValues, val: string | number | null | StationAccess[]) {
    const next = { ...values, [key]: val };
    setValues(next);
    setSaved(false);
    setErr('');
    // 値ベースの dirty 判定: 編集で基準値と同じ内容に戻したら未保存扱いを解除する
    setIsDirty(!valuesEqual(next, baselineRef.current));
    changeRevRef.current += 1; // Esc 警告後の再編集検知用（drawer.tsx の3段階 Esc）
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    saveNow();
  }

  function saveNow() {
    if (pending) return;
    const unsetLines = values.station_accesses.filter(
      (s) => s.station.trim() !== '' && s.lines.length === 0
    );
    if (unsetLines.length > 0) {
      setErr(`路線を選択してください（${unsetLines.map((s) => s.station).join('、')}）`);
      return;
    }
    start(async () => {
      // 連絡先欄を隠しているときは連絡先列を書き込まない
      //（隠れた古い値で別フォームの保存を巻き戻さないため）
      const result = await saveShop(shopId, values, { skipContactFields: hideContactFields });
      if (result.success) { setSaved(true); setIsDirty(false); baselineRef.current = values; onSaved?.(values); }
      else setErr(result.error);
    });
  }

  useSaveShortcut({ enabled: !pending, scopeRef: formRef, onSave: saveNow });

  // キャンセル: 変更を破棄して基準値（初期値 or 最終保存時点）へ戻す
  function handleCancel() {
    setValues(baselineRef.current);
    setIsDirty(false);
    setErr('');
    setSaved(false);
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-5">
      <ShopFields values={values} onChange={handleChange} hideContactFields={hideContactFields} />

      <div className="flex items-center justify-end gap-4 border-t border-ink/10 pt-5">
        {saved && <span className="text-xs text-emerald-600">保存しました</span>}
        {err   && <span className="text-xs text-red-500">{err}</span>}
        <button type="submit" disabled={pending} className="btn-solid">
          {pending ? '保存中...' : '保存する'}
        </button>
      </div>

      {/* 変更中のみドロワー下部に出すフロート保存バー。
          ドロワーパネルは transform を持つため、fixed の包含ブロックがパネル自身になり
          bottom-0/inset-x-0 でパネル下端いっぱいに張り付く（画面ではなくドロワー基準）。
          未保存のまま閉じようとしたときの注意喚起は Drawer 側の縁フラッシュが担う */}
      {inDrawer && isDirty && (
        <div className="fixed inset-x-0 bottom-0 z-10 flex items-center justify-end gap-3 border-t border-ink/10 bg-white/95 px-6 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.06)] backdrop-blur">
          {/* ブロック時のハイライト: 赤テキストのオーバーレイを縁グローと同一キーフレーム
              （drawer-edge-flash・1s）で重ねるため、点灯・消灯のタイミングが完全に一致する */}
          <span className="relative mr-auto text-xs text-ink/40">
            保存されていない変更があります
            {flashUnsaved > 0 && (
              <span
                key={flashUnsaved}
                aria-hidden
                className="absolute inset-0 text-red-600"
                style={{ animation: 'drawer-edge-flash 1s ease-in-out forwards' }}
              >
                保存されていない変更があります
              </span>
            )}
          </span>
          {err && <span className="text-xs text-red-500">{err}</span>}
          <button type="button" onClick={handleCancel} disabled={pending} className="btn">
            キャンセル
          </button>
          <button type="submit" disabled={pending} className="btn-solid">
            {pending ? '保存中...' : '保存する'}
          </button>
        </div>
      )}
    </form>
  );
}
