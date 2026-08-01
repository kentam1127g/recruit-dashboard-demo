// Supabase クライアントのスタブ（デモは通信ゼロ・DB なし）。
// 元コードとの diff を最小化するため、モジュールパスと export 名を維持する。
// lib/services/* のモックは SupabaseClient 引数を受け取るが一切使わない。

/** ダミークライアント型（実 SDK は依存に含めない） */
export type SupabaseClient = { readonly __mock: true };

const dummyClient: SupabaseClient = { __mock: true };

export function createSupabaseServiceClient(): SupabaseClient {
  return dummyClient;
}

export async function createSupabaseServerClient(): Promise<SupabaseClient> {
  return dummyClient;
}
