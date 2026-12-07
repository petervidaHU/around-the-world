import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/page-placeholder";

export const metadata: Metadata = { title: "Trips" };

export default function Page() {
  return (
    <PagePlaceholder
      title="Trips"
      description="Every trip you have logged, with dates, notes and photos."
    />
  );
}
