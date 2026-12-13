// 名詞說明:平常收合,點開才看,避免頁面太雜
const ALL: Record<string, string> = {
  "0": "列於公告，但該年度無名額。",
  "—": "該年度公告未列此醫院。",
  "共用": "數家醫院合計的名額，公告未分至各院，實際由哪家醫院收訓不一定。",
  "原核定": "PGY 公告修正前的名額。",
  "偏遠地區支援": "公告註明配合偏遠地區支援政策調整名額，例如「3→4」為由 3 名調為 4 名。",
  "結核病計畫": "結核病計畫另列的名額，不含在一般名額內。",
};

export default function Terms({ keys }: { keys: string[] }) {
  return (
    <details className="terms">
      <summary>名詞說明</summary>
      <dl>{keys.map((k) => <div key={k}><dt>{k}</dt><dd>{ALL[k]}</dd></div>)}</dl>
    </details>
  );
}
