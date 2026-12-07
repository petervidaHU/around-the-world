import type { Metadata } from "next";
import { PagePlaceholder } from "@/components/page-placeholder";

export const metadata: Metadata = { title: "Map" };

export default function Page() {
  return (
    <PagePlaceholder
      title="Map"
      description="An interactive map of the places you have visited."
    />
  );
}
