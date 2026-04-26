import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";

export interface SystemHealth {
  id: string;
  serviceName: string;
  status: "healthy" | "degraded" | "down" | "unknown";
  lastCheckedAt: string;
  details: string | null;
}

interface SystemHealthGridProps {
  items: SystemHealth[];
}

const HEALTH_CONFIG: Record<
  SystemHealth["status"],
  { dot: string; badge: string; label: string }
> = {
  healthy: {
    dot: "bg-emerald-500",
    badge: "text-emerald-600 bg-emerald-50 ring-emerald-200",
    label: "healthy",
  },
  degraded: {
    dot: "bg-amber-500",
    badge: "text-amber-600 bg-amber-50 ring-amber-200",
    label: "degraded",
  },
  down: {
    dot: "bg-rose-500",
    badge: "text-rose-600 bg-rose-50 ring-rose-200",
    label: "down",
  },
  unknown: {
    dot: "bg-slate-400",
    badge: "text-slate-500 bg-slate-100 ring-slate-200",
    label: "unknown",
  },
};

export function SystemHealthGrid({ items }: SystemHealthGridProps) {
  if (items.length === 0) {
    return (
      <div className="flex h-16 items-center justify-center rounded-xl border border-border/40 bg-secondary/20">
        <span className="text-sm text-muted-foreground">No health data available.</span>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => {
        const cfg = HEALTH_CONFIG[item.status];
        const isDown = item.status === "down";
        const isDegraded = item.status === "degraded";

        return (
          <div
            key={item.id}
            className={cn(
              "group flex items-center gap-2.5 rounded-full px-3 py-1.5 ring-1 transition-all",
              isDown
                ? "bg-rose-50 ring-rose-200"
                : isDegraded
                ? "bg-amber-50 ring-amber-200"
                : item.status === "unknown"
                ? "bg-slate-100 ring-slate-200"
                : "bg-white ring-emerald-200"
            )}
            title={item.details ?? item.serviceName}
          >
            <span
              className={cn(
                "inline-block h-2 w-2 rounded-full shrink-0",
                cfg.dot,
                item.status === "healthy" ? "animate-pulse" : ""
              )}
            />
            <span className="text-xs font-medium">{item.serviceName}</span>
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[10px] font-mono ring-1 hidden sm:inline",
                cfg.badge
              )}
            >
              {cfg.label}
            </span>
            <span className="text-[10px] font-mono text-muted-foreground hidden md:inline">
              {formatDistanceToNow(new Date(item.lastCheckedAt), { addSuffix: true })}
            </span>
          </div>
        );
      })}
    </div>
  );
}
