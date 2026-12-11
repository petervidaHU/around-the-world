import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSubtitle } from "@/components/page-subtitle";
import { PageTitle } from "@/components/page-title";
import { TagsManager } from "@/components/tags/tags-manager";
import { listTags } from "@/lib/tags-repo";

export const metadata: Metadata = { title: "Tags" };

// `listTags()` is a cached function, so this part is prerendered into the static
// shell and refreshed by updateTag("tags") after any tag or trip change.
async function Tags() {
  return <TagsManager tags={await listTags()} />;
}

export default function TagsPage() {
  return (
    <section className="flex flex-col gap-6">
      <PageTitle>Tags</PageTitle>
      <PageSubtitle>Labels you can put on trips and use to filter them.</PageSubtitle>
      <Suspense fallback={<p className="text-sm text-zinc-500">Loading tags…</p>}>
        <Tags />
      </Suspense>
    </section>
  );
}
