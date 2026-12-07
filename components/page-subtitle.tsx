import type { ReactNode } from "react";

export function PageSubtitle({ children }: { children: ReactNode }) {
  return <p className="max-w-2xl text-zinc-600 dark:text-zinc-400">{children}</p>;
}
