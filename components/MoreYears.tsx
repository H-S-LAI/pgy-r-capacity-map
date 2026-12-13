export default function MoreYears({ all, onToggle }: { all: boolean; onToggle: () => void }) {
  return <button type="button" className="more" onClick={onToggle} aria-pressed={all}>{all ? "只看近 5 年" : "看更多年度"}</button>;
}
