import { ChartSkeleton } from "@/components/stats/chart-card";

export default function Loading() {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartSkeleton label="yearly chart" />
      <ChartSkeleton label="monthly chart" />
    </div>
  );
}
