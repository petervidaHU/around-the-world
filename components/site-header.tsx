import Link from "next/link";
import { APP_NAME } from "@/lib/nav";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-black/10 bg-white/90 backdrop-blur dark:border-white/10 dark:bg-zinc-950/90">
      <div className="flex h-14 items-center justify-between px-4">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          {APP_NAME}
        </Link>
        <span className="text-sm text-zinc-500 dark:text-zinc-400">
          Personal travel tracker
        </span>
      </div>
    </header>
  );
}
