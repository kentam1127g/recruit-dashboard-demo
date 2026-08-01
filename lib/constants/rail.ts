import companiesData from '@/data/companies.json';

export type RailLine = {
  line_cd:  number;
  name:     string;
  stations: string[]; // "駅"なし正規化名（station_accesses[].station と同形式）
};

export type RailCompany = {
  company_cd: number;
  name:       string;
  lines:      RailLine[];
};

/**
 * 一都三県に駅を持つ鉄道会社 → 路線 → 駅の静的データ（公開データ由来の純定数）。
 * 求人一覧の沿線ファセット（会社→路線→駅カスケード）で使う。
 */
export const RAIL_COMPANIES = companiesData as RailCompany[];

const companyByCd  = new Map<number, RailCompany>();
const lineByCd     = new Map<number, RailLine>();
const lineCompany  = new Map<number, number>();
const stationLines = new Map<string, number[]>();

for (const c of RAIL_COMPANIES) {
  companyByCd.set(c.company_cd, c);
  for (const l of c.lines) {
    lineByCd.set(l.line_cd, l);
    lineCompany.set(l.line_cd, c.company_cd);
    for (const s of l.stations) {
      const arr = stationLines.get(s) ?? [];
      arr.push(l.line_cd);
      stationLines.set(s, arr);
    }
  }
}

export function getRailCompany(cd: number): RailCompany | undefined {
  return companyByCd.get(cd);
}

export function getRailLine(cd: number): RailLine | undefined {
  return lineByCd.get(cd);
}

/** 駅名 → その駅が属する路線 line_cd 一覧（ファセット件数の集計用） */
export function getLinesForStation(name: string): number[] {
  return stationLines.get(name) ?? [];
}

export function getCompanyForLine(cd: number): number | undefined {
  return lineCompany.get(cd);
}
