import Finder from "@/components/Finder";
import { buildCards } from "@/lib/cards";

export default function Page() {
  const { depts, cards } = buildCards();
  return (
    <>
      <h1 className="sr-only">容額地圖</h1>
      <Finder cards={cards} depts={depts} />
    </>
  );
}
