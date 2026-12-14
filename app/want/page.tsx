import Want from "@/components/Want";
import { buildCards } from "@/lib/cards";
import { data } from "@/lib/data";

// 分頁標題用網站名稱;原本的「我想要 | ...」在分享預覽裡讀起來很怪
export const metadata = { title: "PGY/R 容額地圖" };

export default function Page() {
  const { depts, cards } = buildCards();
  return (
    <>
      <h1 className="sr-only">我想要</h1>
      <Want cards={cards} depts={depts} year={data.meta.specLatestYear} />
    </>
  );
}
