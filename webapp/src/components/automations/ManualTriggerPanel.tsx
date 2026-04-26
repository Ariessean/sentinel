import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Play, Loader2, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { Automation } from "./AutomationCard";

interface ManualTriggerPanelProps {
  automations: Automation[];
}

interface TriggerState {
  slug: string;
  status: "idle" | "running" | "done";
}

export function ManualTriggerPanel({ automations }: ManualTriggerPanelProps) {
  const queryClient = useQueryClient();
  const [states, setStates] = useState<Record<string, TriggerState["status"]>>({});

  const triggerMutation = useMutation({
    mutationFn: (slug: string) =>
      api.post<{ success: boolean; runId: string }>("/api/automations/run", { slug }),
    onMutate: (slug) => {
      setStates((prev) => ({ ...prev, [slug]: "running" }));
    },
    onSuccess: (_, slug) => {
      setStates((prev) => ({ ...prev, [slug]: "done" }));
      void queryClient.invalidateQueries({ queryKey: ["automations"] });
      void queryClient.invalidateQueries({ queryKey: ["automation-runs"] });
      // Reset to idle after 2s
      setTimeout(() => {
        setStates((prev) => ({ ...prev, [slug]: "idle" }));
      }, 2000);
    },
    onError: (_, slug) => {
      setStates((prev) => ({ ...prev, [slug]: "idle" }));
    },
  });

  const enabled = automations.filter((a) => a.enabled);

  return (
    <Card className="glass overflow-hidden">
      <CardHeader className="px-5 py-4 border-b border-border/40">
        <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-blue-600 font-medium">
          Manual Triggers
        </div>
        <p className="text-xs text-muted-foreground mt-0.5">
          Run any enabled automation on demand.
        </p>
      </CardHeader>
      <CardContent className="p-4">
        {enabled.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            No enabled automations to trigger.
          </p>
        ) : (
          <div className="space-y-2">
            {enabled.map((automation) => {
              const state = states[automation.slug] ?? "idle";
              const isDone = state === "done";
              const isRunning = state === "running";

              return (
                <div
                  key={automation.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border/40 bg-background/40 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{automation.name}</div>
                    <div className="font-mono text-[10px] text-muted-foreground">
                      {automation.schedule}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className={cn(
                      "h-7 shrink-0 gap-1.5 text-xs transition-all",
                      isDone
                        ? "border-emerald-200 text-emerald-600 hover:bg-emerald-50"
                        : "border-blue-200 text-blue-600 hover:bg-blue-50 hover:text-blue-700"
                    )}
                    disabled={isRunning || isDone}
                    onClick={() => triggerMutation.mutate(automation.slug)}
                  >
                    {isRunning ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : isDone ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <Play className="h-3 w-3" />
                    )}
                    {isRunning ? "Running…" : isDone ? "Triggered" : "Run"}
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
