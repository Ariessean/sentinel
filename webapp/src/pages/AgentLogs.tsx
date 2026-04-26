import { useState, useMemo } from "react";
import { motion } from "motion/react";
import { useAgentRuns, useIngestion } from "@/hooks/useSupabaseData";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Bot, CheckCircle2, XCircle, Loader2, Clock, Filter, Cpu, Coins, Timer, Database } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";

const stagger = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.05, delayChildren: 0.1 } } };
const fadeUp = { hidden: { opacity: 0, y: 16, filter: "blur(4px)" }, visible: { opacity: 1, y: 0, filter: "blur(0px)", transition: { type: "spring" as const, stiffness: 180, damping: 22 } } };

const STATUS = {
  success: { icon: CheckCircle2, color: "#10B981", bg: "rgba(16,185,129,0.10)" },
  running: { icon: Loader2, color: "#38BDF8", bg: "rgba(56,189,248,0.10)" },
  failed: { icon: XCircle, color: "#EF4444", bg: "rgba(239,68,68,0.10)" },
  queued: { icon: Clock, color: "#F59E0B", bg: "rgba(245,158,11,0.10)" },
} as const;

export default function AgentLogs() {
  const { data: runs = [] } = useAgentRuns();
  const { data: ingestions = [] } = useIngestion();
  const [tab, setTab] = useState<"all" | "success" | "running" | "failed">("all");

  const filtered = useMemo(() => (tab === "all" ? runs : runs.filter((r) => r.status === tab)), [runs, tab]);
  const totalTokens = useMemo(() => runs.reduce((s, r) => s + r.tokens_used, 0), [runs]);
  const avgDuration = useMemo(() => {
    const completed = runs.filter((r) => r.duration_ms > 0);
    return completed.length === 0 ? 0 : completed.reduce((s, r) => s + r.duration_ms, 0) / completed.length;
  }, [runs]);

  return (
    <motion.div className="space-y-5" variants={stagger} initial="hidden" animate="visible">
      <motion.div variants={fadeUp}>
        <PageHeader
          eyebrow="Module 07b \u00b7 Telemetry"
          title="Agent Logs"
          description="Live and historical runs of every Sentinel AI subagent \u2014 with token usage, latency, and outputs."
          actions={
            <Button variant="outline" size="sm" className="gap-2 border-border/50 text-muted-foreground hover:bg-foreground/[0.04]">
              <Filter className="h-3.5 w-3.5" /> Filter
            </Button>
          }
        />
      </motion.div>

      <motion.div variants={fadeUp} className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <AgentStat icon={Cpu} label="Active agents" value={String(new Set(runs.map((r) => r.agent_name)).size)} color="#38BDF8" />
        <AgentStat icon={Coins} label="Tokens last 24h" value={`${(totalTokens / 1000).toFixed(1)}K`} color="#10B981" />
        <AgentStat icon={Timer} label="Avg duration" value={`${(avgDuration / 1000).toFixed(2)}s`} color="#F59E0B" />
        <AgentStat icon={Database} label="Ingestions running" value={String(ingestions.filter((i) => i.status === "running").length)} color="#A78BFA" />
      </motion.div>

      <motion.div variants={fadeUp}>
        <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
          <TabsList className="bg-foreground/[0.04] border border-border/50">
            <TabsTrigger value="all" className="data-[state=active]:bg-primary/[0.08] data-[state=active]:text-primary">All ({runs.length})</TabsTrigger>
            <TabsTrigger value="success" className="data-[state=active]:bg-[rgba(16,185,129,0.08)] data-[state=active]:text-[#10B981]">Success</TabsTrigger>
            <TabsTrigger value="running" className="data-[state=active]:bg-primary/[0.08] data-[state=active]:text-primary">Running</TabsTrigger>
            <TabsTrigger value="failed" className="data-[state=active]:bg-[rgba(239,68,68,0.08)] data-[state=active]:text-[#EF4444]">Failed</TabsTrigger>
          </TabsList>
        </Tabs>
      </motion.div>

      <motion.div variants={fadeUp} className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 glass rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/50 bg-[rgba(13,20,33,0.5)] text-left font-mono text-[10px] uppercase tracking-[0.14em] text-[#475569]">
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Agent</th>
                  <th className="px-4 py-3 hidden md:table-cell">Run Type</th>
                  <th className="px-4 py-3 hidden lg:table-cell">Model</th>
                  <th className="px-4 py-3 text-right">Tokens</th>
                  <th className="px-4 py-3 text-right">Duration</th>
                  <th className="px-4 py-3 hidden md:table-cell text-right">Time</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => {
                  const s = STATUS[r.status as keyof typeof STATUS] ?? STATUS.queued;
                  const Icon = s.icon;
                  return (
                    <>
                      <tr key={r.id} className="border-b border-border/30 hover:bg-[rgba(56,189,248,0.03)] transition-colors">
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 ring-1 font-mono text-[10px] uppercase tracking-wider"
                            style={{ background: s.bg, color: s.color, borderColor: s.color + "30" }}>
                            <Icon className={cn("h-3 w-3", r.status === "running" ? "animate-spin" : "")} />
                            {r.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium text-foreground">{r.agent_name}</td>
                        <td className="px-4 py-3 hidden md:table-cell text-muted-foreground">{r.run_type}</td>
                        <td className="px-4 py-3 hidden lg:table-cell font-mono text-[11px] text-primary">{r.model_used}</td>
                        <td className="px-4 py-3 text-right font-mono text-[11px] text-muted-foreground">{(r.tokens_used / 1000).toFixed(1)}K</td>
                        <td className="px-4 py-3 text-right font-mono text-[11px] text-muted-foreground">{(r.duration_ms / 1000).toFixed(2)}s</td>
                        <td className="px-4 py-3 hidden md:table-cell text-right font-mono text-[10px] text-[#475569]">
                          {formatDistanceToNow(new Date(r.created_at), { addSuffix: true })}
                        </td>
                      </tr>
                      {r.output_summary && (
                        <tr key={r.id + "-out"} className="border-b border-border/30">
                          <td colSpan={7} className="px-4 py-2 pl-12 text-[11px] text-[#475569]">
                            <span className="font-mono text-primary/60">\u2514\u2500 </span>
                            {r.output_summary}
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="glass rounded-xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <Database className="h-4 w-4 text-primary" />
            <h3 className="font-display text-sm font-semibold text-foreground">Ingestion Jobs</h3>
          </div>
          <div className="space-y-2">
            {ingestions.map((j) => {
              const isRunning = j.status === "running";
              return (
                <div key={j.id} className="rounded-lg border border-border/50 bg-[rgba(255,255,255,0.02)] p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-foreground">{j.source}</span>
                    <span className="rounded-md px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ring-1"
                      style={{
                        background: j.status === "complete" ? "rgba(16,185,129,0.08)" : isRunning ? "rgba(56,189,248,0.08)" : j.status === "failed" ? "rgba(239,68,68,0.08)" : "rgba(245,158,11,0.08)",
                        color: j.status === "complete" ? "#10B981" : isRunning ? "#38BDF8" : j.status === "failed" ? "#EF4444" : "#F59E0B",
                        borderColor: (j.status === "complete" ? "#10B981" : isRunning ? "#38BDF8" : j.status === "failed" ? "#EF4444" : "#F59E0B") + "30",
                      }}>
                      {j.status}
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-[10px] text-[#475569]">
                    {j.records_processed.toLocaleString()} records \u00b7 started {formatDistanceToNow(new Date(j.started_at), { addSuffix: true })}
                  </div>
                  {isRunning && (
                    <div className="mt-2 h-1 overflow-hidden rounded-full bg-foreground/[0.04]">
                      <div className="h-full w-1/2 animate-pulse bg-[rgba(56,189,248,0.3)] rounded-full" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function AgentStat({ icon: Icon, label, value, color }: { icon: typeof Bot; label: string; value: string; color: string }) {
  return (
    <motion.div whileHover={{ y: -2, boxShadow: `0 8px 30px -12px ${color}40` }} className="glass rounded-xl p-4 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-14 h-14 opacity-15 pointer-events-none" style={{ background: `radial-gradient(circle at top left, ${color}, transparent 70%)` }} />
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: color + "15" }}>
          <Icon className="h-4 w-4" style={{ color }} />
        </div>
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#475569]">{label}</div>
          <div className="font-display text-lg font-semibold text-foreground">{value}</div>
        </div>
      </div>
    </motion.div>
  );
}
