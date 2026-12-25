import { Skeleton } from "@/components/ui/skeleton";

export function LoadingList({ rows = 6 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading">
      <Skeleton className="mb-6 h-8 w-40" />
      <div className="divide-y divide-border border-t border-border">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="space-y-3 py-5">
            <Skeleton className="h-5 w-4/5" />
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-4 w-1/3" />
          </div>
        ))}
      </div>
    </div>
  );
}
