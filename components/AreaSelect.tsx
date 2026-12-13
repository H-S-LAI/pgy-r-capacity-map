import { COUNTIES, REGIONS } from "@/lib/util";

// 縣市選單:全台、北中南東四區,再列有醫院的縣市
export default function AreaSelect({ value, onChange, counties }: { value: string; onChange: (v: string) => void; counties: string[] }) {
  return (
    <select aria-label="地區" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">全台</option>
      <optgroup label="區域">
        {REGIONS.filter((r) => r.counties.some((c) => counties.includes(c))).map((r) => <option key={r.name}>{r.name}</option>)}
      </optgroup>
      <optgroup label="縣市">
        {COUNTIES.filter((n) => counties.includes(n)).map((n) => <option key={n}>{n}</option>)}
      </optgroup>
    </select>
  );
}
