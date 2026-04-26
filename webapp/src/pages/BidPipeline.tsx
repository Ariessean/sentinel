import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { PageHeader } from "@/components/shared/PageHeader";
import { useOpportunities, useMatchScores, usePipeline, useUpdatePipelineStage } from "@/hooks/useSupabaseData";
import { ScoreBadge } from "@/components/shared/ScoreBadge";
import { formatCurrency } from "@/components/shared/CountUp";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { STAGES } from "@/lib/mockData";
import type { Stage, BidPipelineItem, Opportunity, MatchScore } from "@/lib/types";
import { LayoutGrid, Plus, Calendar, GripVertical, Radar } from "lucide-react";
import { cn } from "@/lib/utils";
import { onStageChange } from "@/lib/supabaseHelpers";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { EmptyState } from "@/components/shared/EmptyState";

const stagger = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.06, delayChildren: 0.1 } } };
const fadeUp = { hidden: { opacity: 0, y: 16, filter: "blur(4px)" }, visible: { opacity: 1, y: 0, filter: "blur(0px)", transition: { type: "spring" as const, stiffness: 180, damping: 22 } } };

const STAGE_META: Record<Stage, { label: string; color: string; bg: string; glow: string }> = {
  qualified:  { label: "Qualified",  color: "#94A3B8", bg: "rgba(148,163,184,0.08)", glow: "rgba(148,163,184,0.20)" },
  pursuit:    { label: "Pursuit",    color: "#38BDF8", bg: "rgba(56,189,248,0.08)",  glow: "rgba(56,189,248,0.25)" },
  drafting:   { label: "Drafting",   color: "#A78BFA", bg: "rgba(167,139,250,0.08)", glow: "rgba(167,139,250,0.25)" },
  review:     { label: "Review",     color: "#F59E0B", bg: "rgba(245,158,11,0.08)",  glow: "rgba(245,158,11,0.25)" },
  submitted:  { label: "Submitted",  color: "#3B82F6", bg: "rgba(59,130,246,0.08)",  glow: "rgba(59,130,246,0.25)" },
  awarded:    { label: "Awarded",    color: "#10B981", bg: "rgba(16,185,129,0.08)",  glow: "rgba(16,185,129,0.25)" },
  lost:       { label: "Lost",       color: "#EF4444", bg: "rgba(239,68,68,0.08)",   glow: "rgba(239,68,68,0.25)" },
};

export default function BidPipeline() {
  const { data: opps = [] } = useOpportunities();
  const { data: scores = [] } = useMatchScores();
  const { data: pipeline = [] } = usePipeline();
  const updateStage = useUpdatePipelineStage();
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const navigate = useNavigate();

  const oppById = useMemo(() => new Map(opps.map((o) => [o.id, o])), [opps]);
  const scoreById = useMemo(() => new Map(scores.map((s) => [s.opportunity_id, s])), [scores]);

  const totalValue = pipeline
    .filter((p) => !["awarded", "lost"].includes(p.stage))
    .reduce((s, p) => s + (oppById.get(p.opportunity_id)?.estimated_value ?? 0), 0);

  return (
    <motion.div className="space-y-5" variants={stagger} initial="hidden" animate="visible">
      <motion.div variants={fadeUp}>
        <PageHeader
          eyebrow="Module 03 \u00b7 Pursuit"
          title="Bid Pipeline"
          description="Drag bids across stage gates. Updates sync to Supabase in real time."
          actions={
            <>
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Button variant="outline" size="sm" className="gap-2 border-border/50 text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground">
                  <LayoutGrid className="h-3.5 w-3.5" /> Board view
                </Button>
              </motion.div>
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Button size="sm" className="gap-2 bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#080C14] font-semibold">
                  <Plus className="h-3.5 w-3.5" /> New bid
                </Button>
              </motion.div>
            </>
          }
        />
      </motion.div>

      {/* KPIs */}
      <motion.div variants={fadeUp} className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <PipelineStat label="Pipeline value" value={formatCurrency(totalValue)} accent="#38BDF8" />
        <PipelineStat label="Active bids" value={String(pipeline.filter((p) => !["awarded", "lost"].includes(p.stage)).length)} />
        <PipelineStat label="In review" value={String(pipeline.filter((p) => p.stage === "review").length)} accent="#F59E0B" />
        <PipelineStat label="Awarded" value={String(pipeline.filter((p) => p.stage === "awarded").length)} accent="#10B981" />
      </motion.div>

      {/* Kanban */}
      <motion.div variants={fadeUp} className="overflow-x-auto pb-4">
        <div className="grid auto-cols-[minmax(280px,1fr)] grid-flow-col gap-4 min-w-fit">
          {STAGES.map((stage) => {
            const meta = STAGE_META[stage];
            const items = pipeline.filter((p) => p.stage === stage);
            const stageValue = items.reduce((s, p) => s + (oppById.get(p.opportunity_id)?.estimated_value ?? 0), 0);
            return (
              <div
                key={stage}
                className={cn(
                  "rounded-xl p-3 transition-all min-h-[400px] border",
                  draggingId ? "border-[rgba(56,189,248,0.2)] bg-[rgba(56,189,248,0.02)]" : "border-border/50 bg-[rgba(13,20,33,0.4)]"
                )}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (draggingId) {
                    const item = pipeline.find(p => p.id === draggingId);
                    const opp = item ? oppById.get(item.opportunity_id) : undefined;
                    updateStage.mutate({ id: draggingId, stage });
                    onStageChange(draggingId, item?.opportunity_id ?? "", stage, opp?.title ?? "Unknown Opportunity").then(() => {
                      if (stage === "drafting") {
                        toast.success("Proposal draft auto-created", {
                          description: "Executive summary, tech approach & more ready for editing",
                          action: { label: "Open Proposal Workspace \u2192", onClick: () => navigate("/proposals") },
                        });
                      } else if (stage === "review") {
                        toast.success("Moved to Review", {
                          description: `${opp?.title ?? "Opportunity"} is ready for approval`,
                          action: { label: "Open Approval Queue \u2192", onClick: () => navigate("/approvals") },
                        });
                      } else {
                        toast.success(`Moved to ${stage.charAt(0).toUpperCase() + stage.slice(1)}`);
                      }
                    });
                    setDraggingId(null);
                  }
                }}
              >
                <div className="flex items-center justify-between mb-3 px-1">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full" style={{ background: meta.color, boxShadow: `0 0 8px ${meta.glow}` }} />
                    <span className="font-display text-sm font-semibold text-foreground">{meta.label}</span>
                    <span className="font-mono text-[10px] text-[#475569]">{items.length}</span>
                  </div>
                  <span className="font-mono text-[10px] text-[#475569]">{formatCurrency(stageValue)}</span>
                </div>

                <div className="space-y-2">
                  <AnimatePresence mode="popLayout">
                    {items.map((bp) => (
                      <BidCard
                        key={bp.id}
                        bp={bp}
                        opp={oppById.get(bp.opportunity_id)}
                        match={scoreById.get(bp.opportunity_id)}
                        stageColor={meta.color}
                        onDragStart={() => setDraggingId(bp.id)}
                        onDragEnd={() => setDraggingId(null)}
                      />
                    ))}
                  </AnimatePresence>
                  {items.length === 0 && (
                    <div className="rounded-lg border border-dashed border-border/50 p-6 text-center text-[11px] text-[#475569]">
                      Drop here
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>
    </motion.div>
  );
}

function PipelineStat({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <motion.div
      whileHover={{ y: -2, boxShadow: accent ? `0 8px 30px -12px ${accent}40` : "none" }}
      className="glass rounded-xl p-4 relative overflow-hidden"
    >
      {accent && (
        <div className="absolute top-0 left-0 w-16 h-16 opacity-20 pointer-events-none"
          style={{ background: `radial-gradient(circle at top left, ${accent}, transparent 70%)` }} />
      )}
      <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#475569]">{label}</div>
      <div className="mt-1 font-display text-xl font-semibold" style={{ color: accent ?? "#F0F6FF" }}>{value}</div>
    </motion.div>
  );
}

function BidCard({ bp, opp, match, stageColor, onDragStart, onDragEnd }: {
  bp: BidPipelineItem; opp?: Opportunity; match?: MatchScore; stageColor: string;
  onDragStart: () => void; onDragEnd: () => void;
}) {
  if (!opp) return null;
  const days = Math.max(0, Math.ceil((new Date(opp.response_deadline).getTime() - Date.now()) / 86_400_000));
  const initials = (bp.assigned_to ?? "?").split(/\s+/).map((p) => p[0]).join("").toUpperCase().slice(0, 2);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      whileHover={{ y: -3, borderColor: "rgba(99,179,237,0.35)", boxShadow: "0 8px 30px -12px rgba(56,189,248,0.25)" }}
      transition={{ type: "spring", stiffness: 200, damping: 24 }}
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className="group relative cursor-grab active:cursor-grabbing rounded-xl border border-border/50 bg-card p-3 transition-colors"
    >
      {/* Top color accent */}
      <div className="absolute top-0 left-3 right-3 h-px" style={{ background: `linear-gradient(90deg, transparent, ${stageColor}60, transparent)` }} />

      <GripVertical className="absolute right-1.5 top-1.5 h-3 w-3 text-[#475569] opacity-0 group-hover:opacity-60 transition" />
      <div className="flex items-start justify-between gap-2">
        <span className="font-mono text-[11px] text-primary truncate">{opp.solicitation_number}</span>
        <ScoreBadge score={match?.score ?? 0} size="sm" />
      </div>
      <div className="mt-1.5 line-clamp-2 text-sm font-medium leading-tight text-foreground">{opp.title}</div>

      <div className="mt-2 flex items-center justify-between">
        <span className="font-display text-base font-semibold text-foreground">{formatCurrency(opp.estimated_value)}</span>
        <span className={cn("font-mono text-[10px] inline-flex items-center gap-1", days <= 3 ? "text-[#EF4444]" : days <= 7 ? "text-[#F59E0B]" : "text-[#475569]")}>
          <Calendar className="h-2.5 w-2.5" /> {days}d
        </span>
      </div>

      {bp.readiness !== undefined && (
        <div className="mt-2.5">
          <div className="flex items-center justify-between text-[10px] text-[#475569] font-mono">
            <span>Readiness</span>
            <span>{bp.readiness}%</span>
          </div>
          <div className="mt-1 h-1 overflow-hidden rounded-full bg-foreground/[0.04]">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${bp.readiness}%` }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              className="h-full rounded-full"
              style={{
                background: (bp.readiness ?? 0) >= 80 ? "#10B981" : (bp.readiness ?? 0) >= 50 ? "#38BDF8" : "#F59E0B",
              }}
            />
          </div>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between">
        {bp.stage_gate_status ? (
          <span className="truncate rounded-md bg-foreground/[0.04] px-1.5 py-0.5 text-[10px] text-[#475569] ring-1 ring-[rgba(255,255,255,0.07)]">
            {bp.stage_gate_status}
          </span>
        ) : <span />}
        <Avatar className="h-6 w-6 text-[10px]">
          <AvatarFallback className="bg-primary/[0.12] text-primary font-mono">{initials}</AvatarFallback>
        </Avatar>
      </div>
    </motion.div>
  );
}
