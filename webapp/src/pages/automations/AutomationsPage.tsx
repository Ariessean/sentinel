import { useQuery } from "@tanstack/react-query";
import { Loader2, Activity, Zap, Bot, AlertTriangle } from "lucide-react";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/shared/PageHeader";
import { AutomationCard } from "@/components/automations/AutomationCard";
import { AgentLoopCard } from "@/components/automations/AgentLoopCard";
import { RunHistoryTable } from "@/components/automations/RunHistoryTable";
import { SystemHealthGrid } from "@/components/automations/SystemHealthGrid";
import { ManualTriggerPanel } from "@/components/automations/ManualTriggerPanel";
import type { Automation } from "@/components/automations/AutomationCard";
import type { AgentLoop } from "@/components/automations/AgentLoopCard";
import type { SystemHealth } from "@/components/automations/SystemHealthGrid";

function SectionHeader({
  icon: Icon,
  label,
  count,
}: {
  icon: typeof Zap;
  label: string;
  count?: number;
}) {
  return (
    <div className="flex items-center gap-2 mb-4">
      <Icon className="h-4 w-4 text-blue-600" />
      <h2 className="text-lg font-semibold">{label}</h2>
      {count !== undefined ? (
        <span className="rounded-full bg-secondary px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
          {count}
        </span>
      ) : null}
    </div>
  );
}

function LoadingGrid({ cols = 3 }: { cols?: number }) {
  return (
    <div
      className={`grid grid-cols-1 md:grid-cols-2 ${
        cols === 3 ? "lg:grid-cols-3" : "lg:grid-cols-2"
      } gap-4`}
    >
      {Array.from({ length: cols }).map((_, i) => (
        <div
          key={i}
          className="h-48 rounded-xl bg-secondary/40 animate-pulse"
        />
      ))}
    </div>
  );
}

export default function AutomationsPage() {
  const { data: automations = [], isLoading: loadingAutomations } = useQuery<Automation[]>({
    queryKey: ["automations"],
    queryFn: () => api.get<Automation[]>("/api/automations"),
  });

  const { data: agentLoops = [], isLoading: loadingLoops } = useQuery<AgentLoop[]>({
    queryKey: ["agent-loops"],
    queryFn: () => api.get<AgentLoop[]>("/api/agents/loops"),
  });

  const { data: systemHealth = [], isLoading: loadingHealth } = useQuery<SystemHealth[]>({
    queryKey: ["system-health"],
    queryFn: () => api.get<SystemHealth[]>("/api/system-health"),
  });

  return (
    <div className="space-y-8">
      {/* Page header */}
      <PageHeader
        eyebrow="SENTINEL AI"
        title="Automation Center"
        description="Scheduled agents, cron jobs & system health"
        actions={
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 ring-1 ring-emerald-200">
              <span className="pulse-dot text-emerald-500" />
              <span className="font-mono text-[11px] text-emerald-600 font-medium">
                Sentinel Online
              </span>
            </div>
          </div>
        }
      />

      {/* System health strip */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <Activity className="h-4 w-4 text-blue-600" />
          <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-blue-600 font-medium">
            System Health
          </span>
        </div>
        {loadingHealth ? (
          <div className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Loading health status…</span>
          </div>
        ) : (
          <SystemHealthGrid items={systemHealth} />
        )}
      </section>

      {/* Automations grid + manual triggers side panel */}
      <section>
        <SectionHeader
          icon={Zap}
          label="Active Automations"
          count={automations.length}
        />
        {loadingAutomations ? (
          <LoadingGrid cols={3} />
        ) : automations.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-border/40 bg-secondary/20 py-14 text-center">
            <AlertTriangle className="h-8 w-8 text-muted-foreground mb-3" />
            <p className="text-sm font-medium text-muted-foreground">No automations configured</p>
            <p className="text-xs text-muted-foreground mt-1">
              Add automation jobs to the backend to see them here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Automation cards — takes up 3/4 */}
            <div className="lg:col-span-3">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {automations.map((automation) => (
                  <AutomationCard key={automation.id} automation={automation} />
                ))}
              </div>
            </div>
            {/* Manual trigger panel — takes up 1/4 */}
            <div className="lg:col-span-1">
              <ManualTriggerPanel automations={automations} />
            </div>
          </div>
        )}
      </section>

      {/* Agent loops section */}
      <section>
        <SectionHeader
          icon={Bot}
          label="Agent Loops"
          count={agentLoops.length}
        />
        {loadingLoops ? (
          <LoadingGrid cols={2} />
        ) : agentLoops.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-border/40 bg-secondary/20 py-14 text-center">
            <Bot className="h-8 w-8 text-muted-foreground mb-3" />
            <p className="text-sm font-medium text-muted-foreground">No agent loops running</p>
            <p className="text-xs text-muted-foreground mt-1">
              Agent loops will appear here once configured.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {agentLoops.map((loop) => (
              <AgentLoopCard key={loop.id} loop={loop} />
            ))}
          </div>
        )}
      </section>

      {/* Recent runs table */}
      <section>
        <SectionHeader icon={Activity} label="Recent Runs" />
        <RunHistoryTable />
      </section>
    </div>
  );
}
