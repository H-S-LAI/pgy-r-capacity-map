import type { NameInfo, SpecYear } from "./types";

export const DEFAULT_FROM = 111;

export const COUNTIES = ["基隆市", "臺北市", "新北市", "桃園市", "新竹市", "新竹縣", "苗栗縣", "臺中市", "彰化縣", "南投縣",
  "雲林縣", "嘉義市", "嘉義縣", "臺南市", "高雄市", "屏東縣", "宜蘭縣", "花蓮縣", "臺東縣"];
export const countyRank = (c: string) => { const i = COUNTIES.indexOf(c); return i < 0 ? 99 : i; };

export const shortName = (key: string, names: Record<string, NameInfo>) => names[key]?.short ?? key.replace(/[((]委託.*$/, "");

export type Cell = {
  own: number | null; // 這家(含同院其他公告名稱)的名額合計
  shared: { n: number; others: string[] }[];
  tb: number;
} | null; // null = 該年公告沒有列這家

export function cellOf(year: SpecYear | undefined, key: string): Cell {
  const entries = year?.hospitals[key];
  if (!year || !entries) return null;
  const nums = entries.filter((e) => e.n !== null);
  const ranges = [...new Set(entries.flatMap((e) => (e.shared ? [e.shared] : [])))];
  return {
    own: nums.length ? nums.reduce((t, e) => t + e.n!, 0) : null,
    shared: ranges.map((r) => ({ n: year.shared[r].n, others: year.shared[r].members.filter((m) => m !== key) })),
    tb: entries.reduce((t, e) => t + (e.tb ?? 0), 0),
  };
}

export function cellText(c: Cell) {
  if (!c) return "—";
  const parts = [...(c.own !== null ? [String(c.own)] : []), ...c.shared.map((s) => `${s.n} 共用`)];
  return parts.length ? parts.join("+") : "空白";
}

// 地圖圓點大小用:自己的名額;只有共用時取共用數
// 共用名額是數家醫院合計,不算進單一醫院的名額
export const seatsOf = (c: Cell) => (c ? c.own ?? 0 : 0);
// 排序用:自己有名額的依名額;只有共用的排在後面,但在 0 名之前
export const sortSeats = (c: Cell) => { const own = seatsOf(c); return own > 0 ? own : c?.shared.some((s) => s.n > 0) ? 0.5 : own; };

export const hasSeats = (c: Cell) => !!c && ((c.own ?? 0) > 0 || c.shared.some((s) => s.n > 0));

export function sharedSentence(c: Cell, names: Record<string, NameInfo>) {
  return c?.shared.map((s) => `與${s.others.map((k) => shortName(k, names)).join("、")}共用 ${s.n} 名`).join(";") ?? "";
}

export const yearList = (years: (string | number)[], all: boolean) =>
  years.map(Number).filter((y) => all || y >= DEFAULT_FROM).sort((a, b) => b - a);

export function yearRange(ys: number[]) {
  const s = [...ys].sort((a, b) => a - b);
  const out: string[] = [];
  for (let i = 0; i < s.length; i++) {
    let j = i;
    while (s[j + 1] === s[j] + 1) j++;
    out.push(i === j ? `${s[i]}` : `${s[i]}–${s[j]}`);
    i = j;
  }
  return out.join("、");
}

// 評鑑層級顏色:地圖圓點和層級標籤共用
export const LEVELS: { name: string; color: string }[] = [
  { name: "醫學中心", color: "#0b63b6" },
  { name: "區域醫院－準醫學中心", color: "#b4407f" },
  { name: "區域醫院", color: "#0a8463" },
  { name: "地區醫院", color: "#d98200" },
];
export const NO_LEVEL_COLOR = "#8a9099";
export const levelColor = (level: string | null) => LEVELS.find((l) => l.name === level)?.color ?? NO_LEVEL_COLOR;

// 北中南東:選區域等於一次選該區所有縣市(依國發會區域劃分)
export const REGIONS: { name: string; counties: string[] }[] = [
  { name: "北部", counties: ["基隆市", "臺北市", "新北市", "桃園市", "新竹市", "新竹縣", "宜蘭縣"] },
  { name: "中部", counties: ["苗栗縣", "臺中市", "彰化縣", "南投縣", "雲林縣"] },
  { name: "南部", counties: ["嘉義市", "嘉義縣", "臺南市", "高雄市", "屏東縣"] },
  { name: "東部", counties: ["花蓮縣", "臺東縣"] },
];
// area 可以是空字串(全台)、區域名稱或縣市名稱
export const inArea = (county: string, area: string) =>
  !area || county === area || !!REGIONS.find((r) => r.name === area)?.counties.includes(county);
