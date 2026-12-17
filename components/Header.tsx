"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Header({ updated }: { updated: string }) {
  const path = usePathname();
  const spec = path.startsWith("/specialty"), want = path.startsWith("/want");
  return (
    <div className="band"><header>
      <div className="brand-row">
        <Link href="/" className="brand">
          <b><img src="/logo-v2.svg" alt="" className="logo" width={20} height={20} />PGY/R 容額地圖</b>
        </Link>
        <span className="updated-top">資料更新至 {updated}</span>
      </div>
      <nav>
        <Link href="/" aria-current={spec || want ? undefined : "page"}>容額地圖</Link>
        <Link href="/specialty/" aria-current={spec ? "page" : undefined}>歷年變化</Link>
        <Link href="/want/" aria-current={want ? "page" : undefined}>我想要</Link>
      </nav>
    </header></div>
  );
}
