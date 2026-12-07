import { APP_NAME } from "@/lib/nav";

export function SiteFooter() {
  return (
    <footer className="border-t border-black/10 px-4 py-4 text-sm text-zinc-500 dark:border-white/10 dark:text-zinc-400">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <span>
          © {APP_NAME}
        </span>
        <span>Personal use only</span>
      </div>
    </footer>
  );
}
