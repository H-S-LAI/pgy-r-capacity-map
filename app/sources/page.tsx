import { data } from "@/lib/data";

export const metadata = { title: "原始公告 | PGY/R 容額地圖" };

const ext = { target: "_blank", rel: "noreferrer" } as const;

export default function Sources() {
  const specs = Object.values(data.specialties);
  const years = [...new Set(specs.flatMap((s) => Object.keys(s.years)).map(Number))].sort((a, b) => b - a);
  const pgy = new Map<string, { date: string; url: string; years: string[] }>();
  for (const h of data.hospitals)
    for (const [y, p] of Object.entries(h.pgy)) {
      const e = pgy.get(p.url) ?? { date: p.date, url: p.url, years: [] };
      if (!e.years.includes(y)) e.years.push(y);
      pgy.set(p.url, e);
    }
  return (
    <>
      <h1>原始公告</h1>
      <p className="note">
        所有連結都連到衛福部網站。專科容額公告是每個學年度包成一個 ZIP，下載後依下面列的檔名找到該科。
      </p>

      <h2>PGY 訓練容額</h2>
      <p className="small muted">
        <a href="https://dep.mohw.gov.tw/DOMA/lp-964-106.html" {...ext}>衛福部 PGY 公告專區</a>
      </p>
      <ul className="downloads">
        {[...pgy.values()].sort((a, b) => b.years[0].localeCompare(a.years[0])).map((p) => (
          <li key={p.url}>
            <span>{p.years.sort().join("、")} 學年度 PGY1</span>
            <span className="muted small">{p.date} 公告</span>
            <a href={p.url} {...ext}>PDF</a>
          </li>
        ))}
      </ul>

      <h2>專科醫師訓練容額</h2>
      <p className="small muted">
        <a href="https://dep.mohw.gov.tw/DOMA/fp-2713-46862-106.html" {...ext}>衛福部專科醫師訓練醫院認定結果</a>
      </p>
      {years.map((y) => {
        const list = specs.filter((s) => s.years[y]);
        const zips = [...new Set(list.map((s) => s.years[y].zip))];
        return (
          <details key={y} open={y === years[0]}>
            <summary>{y} 學年度</summary>
            <p className="small">{zips.map((z) => <a key={z} href={z} {...ext}>下載 {y} 學年度官方 ZIP</a>)}</p>
            <ul className="downloads">
              {list.map((s) => (
                <li key={s.slug}>
                  <span>{s.name}</span>
                  <span className="muted small">{s.years[y].date} 公告</span>
                  <span className="small">{s.years[y].file}</span>
                </li>
              ))}
            </ul>
          </details>
        );
      })}
    </>
  );
}
