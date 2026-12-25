import { formatDuration } from "@/lib/humor";
import { cn } from "@/lib/utils";

/** Running time against the target, as a meter when there is a target. */
export function RunTime({
  seconds,
  target,
  prefix,
}: {
  seconds: number;
  target: number | null;
  prefix?: string;
}) {
  const over = target !== null && seconds > target;
  return (
    <span className="block">
      <span className="flex justify-between gap-3 tabular-nums">
        {prefix ? <span className="text-muted">{prefix}</span> : null}
        <span>
          {formatDuration(seconds)}
          {target ? <span className="text-muted"> of {formatDuration(target)}</span> : null}
        </span>
      </span>
      {target ? (
        <>
          <span aria-hidden className="mt-2 block h-1.5 overflow-hidden rounded-full bg-border">
            <span
              className={cn("block h-full rounded-full", over ? "bg-danger" : "bg-chart")}
              style={{ width: `${Math.min(100, (seconds / target) * 100)}%` }}
            />
          </span>
          <span className={cn("mt-1.5 block text-sm", over ? "text-danger" : "text-muted")}>
            {over
              ? `${formatDuration(seconds - target)} over the light`
              : seconds === target
                ? "Right on time"
                : `${formatDuration(target - seconds)} left`}
          </span>
        </>
      ) : null}
    </span>
  );
}
