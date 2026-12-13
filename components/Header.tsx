"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Header({ updated }: { updated: string }) {
  const path = usePathname();
  const spec = path.startsWith("/specialty"), want = path.startsWith("/want");
  return (
    <div className="band"><header>
      <Link href="/" className="brand">
        <b>PGY/R 容額地圖</b>
      </Link>
      <nav>
        <Link href="/" aria-current={spec || want ? undefined : "page"}>名額地圖</Link>
        <Link href="/specialty/" aria-current={spec ? "page" : undefined}>歷年變化</Link>
        <Link href="/want/" aria-current={want ? "page" : undefined}>我想要</Link>
      </nav>
    </header></div>
  );
}
