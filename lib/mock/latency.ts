/**
 * モック actions 共通の疑似レイテンシ。
 * 静的デモでは通信が発生しないため、保存・フェッチのローディング状態を
 * 見せる目的で各モック action がこれを挟む（規約: 250ms 程度）。
 */
export function sleep(ms = 250): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
