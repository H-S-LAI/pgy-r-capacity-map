"use client";
import { useState } from "react";

export default function Trend({ points, label }: { points: { year: number; total: number }[]; label: string }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...points.map((p) => p.total));
  const dense = points.length > 8;
  const shown = points.find((p) => p.year === active) ?? points.at(-1);
  return (
    <figure className="trend">
      {dense && shown && <figcaption>{shown.year} 學年度:{shown.total} 名(點長條看各年)</figcaption>}
      <div className="bars" role="img" aria-label={`${label}:${points.map((p) => `${p.year} 年 ${p.total} 名`).join(",")}`}>
        {points.map((p, i) => (
          <button type="button" key={p.year} className="bar" title={`${p.year} 學年度 ${p.total} 名`}
            onClick={() => setActive(p.year)} onMouseEnter={() => setActive(p.year)}>
            <span className="val">{!dense || i === 0 || i === points.length - 1 ? p.total : ""}</span>
            <span className="track"><span className="fill" style={{ height: `${(p.total / max) * 100}%` }} /></span>
            <span className="yr">{!dense || (points.length - 1 - i) % 4 === 0 ? p.year : ""}</span>
          </button>
        ))}
      </div>
    </figure>
  );
}
