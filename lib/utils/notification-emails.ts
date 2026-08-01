// 店舗の通知メール（notification_email）の複数アドレス対応ユーティリティ。
// 保存値は text 1本で「a@x.com, b@y.com」のカンマ区切り。
// 先頭のアドレスが主アドレス（単一値が要る場面で使う）

const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** カンマ/改行区切りの入力をアドレス配列に分割する（trim・空要素除去。形式チェックはしない）。
 *  区切りは改行・半角カンマに加え全角カンマ・読点も受け付ける（非エンジニアのコピペ対策）。
 *  重複は大文字小文字を無視して排除し、初出の表記を保持する（二重送信防止） */
export function splitNotificationEmails(raw: string | null | undefined): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of raw.split(/[\n,、，]+/)) {
    const email = part.trim();
    if (!email) continue;
    const key = email.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(email);
  }
  return result;
}

/** 保存用に正規化する。空なら null・不正アドレスが混ざっていれば error を返す */
export function normalizeNotificationEmails(raw: string): { value: string | null; error?: string } {
  const list = splitNotificationEmails(raw);
  if (list.length === 0) return { value: null };
  const invalid = list.find((e) => !EMAIL_FORMAT.test(e));
  if (invalid) return { value: null, error: `メールアドレスの形式が正しくありません: ${invalid}` };
  return { value: list.join(', ') };
}

/** 保存値をフォーム表示用（1行=1アドレス+行末カンマ）に変換する */
export function notificationEmailsToDisplay(stored: string | null | undefined): string {
  return splitNotificationEmails(stored).join(',\n');
}
