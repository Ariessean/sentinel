import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { CheckCircle2, XCircle, Loader2, Minus } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export interface AutomationRun {
  id: string;
  automationId: string;
  status: "running" | "success" | "failed" | "cancelled";
  startedAt: string;
  completedAt: string | null;
  durationMs: number | null;
  errorMessage: string | null;
  triggeredBy: string;
}

const RUN_STATUS: Record<
  AutomationRun["status"],
  { icon: typeof CheckCircle2; cls: string; label: string }
> = {
  success: {
    icon: CheckCircle2,
    cls: "text-emerald-600 bg-emerald-50 ring-emerald-200",
    label: "success",
  },
  failed: {
    icon: XCircle,
    cls: "text-rose-600 bg-rose-50 ring-rose-200",
    label: "failed",
  },
  running: {
    icon: Loader2,
    cls: "text-blue-600 bg-blue-50 ring-blue-200",
    label: "running",
  },
  cancelled: {
    icon: Minus,
    cls: "text-slate-500 bg-slate-100 ring-slate-200",
    label: "cancelled",
  },
};

function formatDuration(ms: number | null): string {
  if (ms === null) return "—";
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

export function RunHistoryTable() {
  const { data: runs = [], isLoading } = useQuery<AutomationRun[]>({
    queryKey: ["automation-runs"],
    queryFn: () => api.get<AutomationRun[]>("/api/automation-runs?limit=20"),
  });

  return (
    <Card className="glass overflow-hidden">
      <CardHeader className="px-5 py-4 border-b border-border/40">
        <div className="flex items-center gap-2">
          <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-blue-600 font-medium">
            Recent Runs
          </div>
          <span className="rounded-full bg-blue-50 px-2 py-0.5 font-mono text-[10px] text-blue-600 ring-1 ring-blue-200">
            {runs.length}
          </span>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : runs.length === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">
            No runs recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/40 bg-secondary/30 text-left">
                  <th className="px-4 py-3 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                    Status
                  </th>
                  <th className="px-4 py-3 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground hidden sm:table-cell">
                    Triggered By
                  </th>
                  <th className="px-4 py-3 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                    Started
                  </th>
                  <th className="px-4 py-3 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground text-right">
                    Duration
                  </th>
                  <th className="px-4 py-3 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground hidden lg:table-cell">
                    Error
                  </th>
                </tr>
              </thead>
              <tbody>
                {runs.map((run) => {
                  const cfg = RUN_STATUS[run.status];
                  const Icon = cfg.icon;
                  return (
                    <tr
                      key={run.id}
                      className="border-b border-border/30 hover:bg-secondary/20 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-mono font-medium ring-1",
                            cfg.cls
                          )}
                        >
                          <Icon
                            className={cn(
                              "h-2.5 w-2.5",
                              run.status === "running" ? "animate-spin" : ""
                            )}
                          />
                          {cfg.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 hidden sm:table-cell font-mono text-xs text-muted-foreground">
                        {run.triggeredBy}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(run.startedAt), {
                          addSuffix: true,
                        })}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs">
                        {formatDuration(run.durationMs)}
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell max-w-xs">
                        {run.errorMessage ? (
                          <span className="font-mono text-[11px] text-rose-600 truncate block">
                            {run.errorMessage}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
