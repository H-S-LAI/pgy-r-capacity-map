"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Header({ updated }: { updated: string }) {
  const spec = usePathname().startsWith("/specialty");
  return (
    <div className="band"><header>
      <Link href="/" className="brand">
        <b>PGY/R 容額地圖</b>
      </Link>
      <nav>
        <Link href="/" aria-current={spec ? undefined : "page"}>找醫院</Link>
        <Link href="/specialty/" aria-current={spec ? "page" : undefined}>找科別</Link>
      </nav>
    </header></div>
  );
}
