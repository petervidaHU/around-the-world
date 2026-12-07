import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/page-placeholder";

export const metadata: Metadata = { title: "Overview" };

export default function Home() {
  return (
    <PagePlaceholder
      title="Overview"
      description="A summary of your travels: where you have been, when, and what stands out."
    />
  );
}
