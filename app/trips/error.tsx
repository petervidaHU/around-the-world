"use client";

import { LoadError } from "@/components/trips/load-error";

export default function Error({ retry }: { retry: () => void }) {
  return <LoadError retry={retry} />;
}
