import { useMutation, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { Play, Square, Loader2, AlertCircle, Bot } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export interface AgentLoop {
  id: string;
  agentName: string;
  loopType: string;
  status: "running" | "stopped" | "error";
  intervalMinutes: number;
  lastRunAt: string | null;
  nextRunAt: string | null;
}

interface AgentLoopCardProps {
  loop: AgentLoop;
}

const STATUS_DOT: Record<AgentLoop["status"], string> = {
  running: "text-emerald-500",
  stopped: "text-slate-400",
  error: "text-rose-500",
};

const STATUS_BADGE: Record<AgentLoop["status"], string> = {
  running: "text-emerald-600 bg-emerald-50 ring-emerald-200",
  stopped: "text-slate-500 bg-slate-100 ring-slate-200",
  error: "text-rose-600 bg-rose-50 ring-rose-200",
};

function intervalLabel(minutes: number): string {
  if (minutes < 60) return `every ${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem === 0 ? `every ${hours}h` : `every ${hours}h ${rem}m`;
}

export function AgentLoopCard({ loop }: AgentLoopCardProps) {
  const queryClient = useQueryClient();

  const startMutation = useMutation({
    mutationFn: () =>
      api.post<{ success: boolean }>("/api/agents/loops/start", {
        agentName: loop.agentName,
      }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["agent-loops"] }),
  });

  const stopMutation = useMutation({
    mutationFn: () =>
      api.post<{ success: boolean }>("/api/agents/loops/stop", {
        agentName: loop.agentName,
      }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["agent-loops"] }),
  });

  const isMutating = startMutation.isPending || stopMutation.isPending;
  const isRunning = loop.status === "running";

  return (
    <Card className="glass overflow-hidden transition-all duration-200 hover:shadow-md">
      <CardContent className="p-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-600">
              <Bot className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0">
              <div className="font-semibold text-sm truncate">{loop.agentName}</div>
              <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                {loop.loopType}
              </div>
            </div>
          </div>
          <span
            className={cn(
              "shrink-0 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-mono font-medium ring-1",
              STATUS_BADGE[loop.status]
            )}
          >
            <span
              className={cn(
                "inline-block h-1.5 w-1.5 rounded-full bg-current",
                isRunning ? "animate-pulse" : ""
              )}
            />
            {loop.status}
          </span>
        </div>

        {/* Status indicator bar */}
        <div className="mb-3">
          {loop.status === "error" ? (
            <div className="flex items-center gap-1.5 rounded-md bg-rose-50 px-2.5 py-1.5 ring-1 ring-rose-200">
              <AlertCircle className="h-3 w-3 text-rose-500 shrink-0" />
              <span className="text-[11px] text-rose-600">Agent encountered an error</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <span className={cn("pulse-dot", STATUS_DOT[loop.status])} />
              <span className="font-mono text-xs text-muted-foreground">
                {intervalLabel(loop.intervalMinutes)}
              </span>
            </div>
          )}
        </div>

        {/* Time details */}
        <div className="grid grid-cols-2 gap-2 mb-4">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-muted-foreground mb-0.5">
              Last Run
            </div>
            <div className="text-xs font-medium">
              {loop.lastRunAt
                ? formatDistanceToNow(new Date(loop.lastRunAt), { addSuffix: true })
                : "—"}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-muted-foreground mb-0.5">
              Next Run
            </div>
            <div className="text-xs font-medium">
              {loop.nextRunAt
                ? formatDistanceToNow(new Date(loop.nextRunAt), { addSuffix: true })
                : isRunning ? "Scheduled" : "—"}
            </div>
          </div>
        </div>

        {/* Action button */}
        <div className="pt-3 border-t border-border/40">
          {isRunning ? (
            <Button
              size="sm"
              variant="outline"
              className="w-full h-7 gap-1.5 text-xs border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
              disabled={isMutating}
              onClick={() => stopMutation.mutate()}
            >
              {isMutating ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Square className="h-3 w-3" />
              )}
              Stop Loop
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              className="w-full h-7 gap-1.5 text-xs border-emerald-200 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700"
              disabled={isMutating}
              onClick={() => startMutation.mutate()}
            >
              {isMutating ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Play className="h-3 w-3" />
              )}
              Start Loop
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
