import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/page-placeholder";

export const metadata: Metadata = { title: "Timeline" };

export default function Page() {
  return (
    <PagePlaceholder
      title="Timeline"
      description="Your travel history in chronological order."
    />
  );
}
