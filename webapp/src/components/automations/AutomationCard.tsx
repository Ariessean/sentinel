import { useMutation, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { Play, Loader2, CheckCircle2, XCircle, Clock, Zap } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

export type AutomationStatus = "idle" | "running" | "success" | "failed";

export interface Automation {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  schedule: string;
  status: AutomationStatus;
  lastRunAt: string | null;
  nextRunAt: string | null;
  enabled: boolean;
}

interface AutomationCardProps {
  automation: Automation;
}

const STATUS_CONFIG: Record<AutomationStatus, { label: string; cls: string; icon: typeof CheckCircle2 }> = {
  idle: {
    label: "idle",
    cls: "text-slate-500 bg-slate-100 ring-slate-200",
    icon: Clock,
  },
  running: {
    label: "running",
    cls: "text-blue-600 bg-blue-50 ring-blue-200",
    icon: Loader2,
  },
  success: {
    label: "success",
    cls: "text-emerald-600 bg-emerald-50 ring-emerald-200",
    icon: CheckCircle2,
  },
  failed: {
    label: "failed",
    cls: "text-rose-600 bg-rose-50 ring-rose-200",
    icon: XCircle,
  },
};

export function AutomationCard({ automation }: AutomationCardProps) {
  const queryClient = useQueryClient();
  const statusCfg = STATUS_CONFIG[automation.status];
  const StatusIcon = statusCfg.icon;

  const triggerMutation = useMutation({
    mutationFn: () =>
      api.post<{ success: boolean; runId: string }>("/api/automations/run", {
        slug: automation.slug,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["automations"] });
      void queryClient.invalidateQueries({ queryKey: ["automation-runs"] });
    },
  });

  const isRunning = automation.status === "running" || triggerMutation.isPending;

  return (
    <Card className="glass overflow-hidden transition-all duration-200 hover:shadow-md">
      <CardContent className="p-4">
        {/* Header row */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-blue-50 text-blue-600">
              <Zap className="h-3.5 w-3.5" />
            </div>
            <h3 className="font-semibold text-sm leading-snug truncate">{automation.name}</h3>
          </div>
          <span
            className={cn(
              "shrink-0 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-mono font-medium ring-1",
              statusCfg.cls
            )}
          >
            <StatusIcon
              className={cn("h-2.5 w-2.5", isRunning ? "animate-spin" : "")}
            />
            {statusCfg.label}
          </span>
        </div>

        {/* Description */}
        {automation.description ? (
          <p className="text-xs text-muted-foreground mb-3 leading-relaxed line-clamp-2">
            {automation.description}
          </p>
        ) : null}

        {/* Schedule */}
        <div className="flex items-center gap-1.5 mb-3">
          <Clock className="h-3 w-3 text-muted-foreground shrink-0" />
          <span className="font-mono text-xs text-muted-foreground">{automation.schedule}</span>
        </div>

        {/* Time details */}
        <div className="grid grid-cols-2 gap-2 mb-4">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-muted-foreground mb-0.5">
              Last Run
            </div>
            <div className="text-xs font-medium">
              {automation.lastRunAt
                ? formatDistanceToNow(new Date(automation.lastRunAt), { addSuffix: true })
                : "—"}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-muted-foreground mb-0.5">
              Next Run
            </div>
            <div className="text-xs font-medium">
              {automation.nextRunAt
                ? formatDistanceToNow(new Date(automation.nextRunAt), { addSuffix: true })
                : "—"}
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between pt-3 border-t border-border/40">
          <div className="flex items-center gap-2">
            <Switch
              checked={automation.enabled}
              className="scale-90"
              aria-label={`${automation.enabled ? "Disable" : "Enable"} ${automation.name}`}
            />
            <span className="text-[11px] text-muted-foreground">
              {automation.enabled ? "Enabled" : "Disabled"}
            </span>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="h-7 gap-1.5 text-xs border-blue-200 text-blue-600 hover:bg-blue-50 hover:text-blue-700"
            disabled={isRunning}
            onClick={() => triggerMutation.mutate()}
          >
            {isRunning ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Play className="h-3 w-3" />
            )}
            {isRunning ? "Running…" : "Run Now"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
