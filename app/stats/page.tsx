import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/page-placeholder";

export const metadata: Metadata = { title: "Statistics" };

export default function Page() {
  return (
    <PagePlaceholder
      title="Statistics"
      description="Derived statistics about your travels, such as countries, distance and days abroad."
    />
  );
}
