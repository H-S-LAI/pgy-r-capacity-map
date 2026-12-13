import Want from "@/components/Want";
import { buildCards } from "@/lib/cards";
import { data } from "@/lib/data";

export const metadata = { title: "我想要 | PGY/R 容額地圖" };

export default function Page() {
  const { depts, cards } = buildCards();
  return (
    <>
      <h1 className="sr-only">我想要</h1>
      <Want cards={cards} depts={depts} year={data.meta.specLatestYear} />
    </>
  );
}
