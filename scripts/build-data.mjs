import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { DEPTS, OTHER_ALIASES, PGY_HOSPITALS } from "./names.mjs";

// 原始資料放在 repo 的 source/;更新時用 npm run sync-source 從整理資料夾複製進來
const src = (p) => fileURLToPath(new URL(`../source/${p}`, import.meta.url));

function parseCsv(text) {
  const rows = [];
  let row = [], cell = "", quoted = false;
  text = text.replace(/^﻿/, "");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell.replace(/\r$/, "")); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows;
  return body.filter((r) => r.length > 1).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""])));
}
const read = (p) => parseCsv(readFileSync(p, "utf8"));
const num = (s) => (s === "" ? null : Number(s));
const fail = (m) => { throw new Error(m); };

const spec = read(src("專科容額_全部_97-115.csv"));
const pgy = read(src("PGY容額_108-115.csv"));
const attrPath = process.env.HOSP_ATTR ?? src("醫院屬性.csv");
const attrs = new Map((existsSync(attrPath) ? read(attrPath) : []).map((r) => [r["醫院比對名"], r]));

const COUNTY = { 台北縣: "新北市", 桃園縣: "桃園市", 台中縣: "臺中市", 台中市: "臺中市", 台南縣: "臺南市", 台南市: "臺南市",
  高雄縣: "高雄市", 台北市: "臺北市", 台東縣: "臺東縣", 台東市: "臺東縣", 屏東市: "屏東縣", 彰化市: "彰化縣", 宜蘭市: "宜蘭縣", 花蓮市: "花蓮縣" };
const county = (c) => COUNTY[c] ?? c;

const canon = new Map(Object.entries(OTHER_ALIASES));
for (const [, key, , aliases] of PGY_HOSPITALS) for (const a of aliases) canon.set(a, key);
const known = new Set(PGY_HOSPITALS.map((h) => h[1]));
for (const r of pgy) if (!known.has(r["醫院比對名"])) fail(`PGY 醫院沒有在 names.mjs: ${r["醫院比對名"]}`);
const specNames = new Set(spec.map((r) => r["醫院比對名"]));
for (const a of canon.keys()) if (!specNames.has(a)) fail(`names.mjs 的別名在專科 CSV 找不到: ${a}`);

const hospitals = PGY_HOSPITALS.map(([slug, key, short]) => {
  const rows = pgy.filter((r) => r["醫院比對名"] === key && r["科別"] === "PGY1");
  const years = {};
  for (const r of rows) {
    years[r["學年度"]] = {
      n: num(r["容額"]), original: num(r["PGY1原核定容額"]), military: num(r["軍費生員額"]),
      date: r["最新公告日期"], url: r["來源附件網址"], page: r["來源網址"], file: r["來源檔案"],
    };
  }
  const last = rows.sort((a, b) => a["學年度"] - b["學年度"]).at(-1);
  const a = attrs.get(key);
  const lat = Number(a?.["緯度"]), lng = Number(a?.["經度"]);
  return {
    slug, key, short, county: county(last["所在縣市"]), pgy: years,
    trial: key.includes("試辦計畫"),
    level: a?.["評鑑層級"] || null,
    levelValid: a?.["評鑑效期"] || null,
    levelSource: a?.["評鑑來源網址"] || null,
    address: a?.["地址"] || null,
    coord: a?.["緯度"] && a?.["經度"] && Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : null,
  };
});

const deptSlug = new Map(DEPTS.map(([s, n]) => [n, s]));
const specialties = Object.fromEntries(DEPTS.map(([slug, name]) => [slug, { slug, name, years: {} }]));
const specCounty = {};
for (const r of [...spec].sort((a, b) => a["學年度"] - b["學年度"])) {
  const slug = deptSlug.get(r["科別"]) ?? fail(`未知科別 ${r["科別"]}`);
  const announced = r["醫院比對名"];
  const key = canon.get(announced) ?? announced;
  if (r["所在縣市"]) specCounty[key] = county(r["所在縣市"]);
  const y = (specialties[slug].years[r["學年度"]] ??= {
    date: r["最新公告日期"], zip: r["來源網址"], file: r["來源檔案"].split("/").at(-1),
    docs: r["公告文號紀錄"], check: r["資料檢核"].startsWith("不符") ? r["資料檢核"] : null, total: 0, hospitals: {}, shared: {},
  });
  const e = { name: announced, n: num(r["容額"]) };
  if (Number(r["結核病計畫容額"])) e.tb = Number(r["結核病計畫容額"]);
  if (r["共用容額"]) {
    e.shared = r["共用範圍"];
    const g = (y.shared[e.shared] ??= { n: Number(r["共用容額"]), members: [] });
    if (g.n !== Number(r["共用容額"])) fail(`共用容額不一致 ${r["學年度"]} ${r["科別"]} ${e.shared}`);
    if (!g.members.includes(key)) g.members.push(key);
  }
  if (r["容額調整紀錄"]) e.adjust = r["容額調整紀錄"];
  const notes = [
    r["R2容額"] !== "" && `公告分 R1、R2 兩欄,表中數字是 R1;R2 ${r["R2容額"]} 名`,
    r["合訓容額"] !== "" && `合訓容額另列 ${r["合訓容額"]} 名`,
    r["主訓合作"] && `附註推定為聯合訓練的${r["主訓合作"]}`,
    r["表格註記"],
  ].filter(Boolean);
  if (notes.length) e.notes = notes;
  (y.hospitals[key] ??= []).push(e);
  y.total += e.n ?? 0;
  if (r["R2容額"]) y.r2 = (y.r2 ?? 0) + Number(r["R2容額"]);
}
for (const s of Object.values(specialties))
  for (const y of Object.values(s.years)) y.total += Object.values(y.shared).reduce((t, g) => t + g.n, 0);

const bySlug = new Map(PGY_HOSPITALS.map(([slug, key, short]) => [key, { slug, short }]));
const names = {};
for (const s of Object.values(specialties))
  for (const y of Object.values(s.years))
    for (const key of Object.keys(y.hospitals))
      names[key] = { county: specCounty[key] ?? "", ...bySlug.get(key) };
for (const h of hospitals) names[h.key] = { county: h.county, slug: h.slug, short: h.short };

// 非 PGY 醫院的評鑑層級與座標:選了科別時,找醫院的列表／地圖也要列出它們
const attrOf = {};
for (const key of Object.keys(names)) {
  if (names[key].slug) continue;
  const a = attrs.get(key);
  if (!a) continue;
  const lat = Number(a["緯度"]), lng = Number(a["經度"]);
  attrOf[key] = { level: a["評鑑層級"] || null, coord: a["緯度"] && a["經度"] && Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : null };
}

const maxDate = (rows) => rows.map((r) => r["最新公告日期"]).filter(Boolean)
  .sort((a, b) => a.split("/").join("") - b.split("/").join("")).at(-1);
const meta = {
  specLatestDate: maxDate(spec), pgyLatestDate: maxDate(pgy),
  specLatestYear: Math.max(...spec.map((r) => +r["學年度"])), pgyLatestYear: Math.max(...pgy.map((r) => +r["學年度"])),
};

mkdirSync(new URL("../data", import.meta.url), { recursive: true });
writeFileSync(new URL("../data/data.json", import.meta.url), JSON.stringify({ meta, hospitals, specialties, names, attrOf }));
console.log(`PGY 醫院 ${hospitals.length},有評鑑層級 ${hospitals.filter((h) => h.level).length},有座標 ${hospitals.filter((h) => h.coord).length}`);
