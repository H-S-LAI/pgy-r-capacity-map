"use client";
import { useRouter } from "next/navigation";

type Opt = { slug: string; name: string };

// 找科別頂端的一句話:預設「各科」看全台總數,選一科就在同一頁換成該科各院名額
export default function SpecialtyPicker({ current = "", options, older = [] }: { current?: string; options: Opt[]; older?: Opt[] }) {
  const router = useRouter();
  return (
    <div className="ask">
      <p className="ask-line">看{" "}
        <span className="pick"><select aria-label="科別" value={current}
          onChange={(e) => router.push(e.target.value ? `/specialty/${e.target.value}/` : "/specialty/", { scroll: false })}>
          <option value="">各科</option>
          {options.map((r) => <option key={r.slug} value={r.slug}>{r.name}</option>)}
          {older.length > 0 && <optgroup label="僅早年有公告">{older.map((r) => <option key={r.slug} value={r.slug}>{r.name}</option>)}</optgroup>}
        </select></span>
        {" "}住院醫師訓練容額
      </p>
    </div>
  );
}
