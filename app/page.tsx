import Finder from "@/components/Finder";
import { data } from "@/lib/data";
import { buildCards } from "@/lib/cards";

export default function Page() {
  const { depts, cards } = buildCards();
  return (
    <>
      <h1 className="sr-only">容額地圖</h1>
      <Finder cards={cards} depts={depts} />
      <p className="updated">資料更新至 {[data.meta.specLatestDate, data.meta.pgyLatestDate].sort().at(-1)}。</p>
    </>
  );
}
