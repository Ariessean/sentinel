import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useApprovals } from "@/hooks/useSupabaseData";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ScoreBadge } from "@/components/shared/ScoreBadge";
import { useQueryClient } from "@tanstack/react-query";
import { Check, X, Pencil, MessageSquare, ShieldAlert, Clock, Filter, ArrowUpDown, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ApprovalRequest } from "@/lib/types";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { EmptyState } from "@/components/shared/EmptyState";
import { handleApprovalDecision } from "@/lib/supabaseHelpers";

const stagger = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.06, delayChildren: 0.1 } } };
const fadeUp = { hidden: { opacity: 0, y: 16, filter: "blur(4px)" }, visible: { opacity: 1, y: 0, filter: "blur(0px)", transition: { type: "spring" as const, stiffness: 180, damping: 22 } } };

const PRIORITY: Record<string, { color: string; bg: string; label: string }> = {
  critical: { color: "#EF4444", bg: "rgba(239,68,68,0.10)", label: "CRITICAL" },
  high:     { color: "#F59E0B", bg: "rgba(245,158,11,0.10)", label: "HIGH" },
  medium:   { color: "#38BDF8", bg: "rgba(56,189,248,0.10)", label: "MEDIUM" },
  low:      { color: "#94A3B8", bg: "rgba(148,163,184,0.08)", label: "LOW" },
};

export default function ApprovalQueue() {
  const { data = [] } = useApprovals();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [tab, setTab] = useState<"pending" | "approved" | "rejected" | "all">("pending");

  const filtered = useMemo(() => tab === "all" ? data : data.filter((d) => d.status === tab), [data, tab]);
  const counts = useMemo(() => ({
    pending: data.filter((d) => d.status === "pending").length,
    approved: data.filter((d) => d.status === "approved").length,
    rejected: data.filter((d) => d.status === "rejected").length,
  }), [data]);

  const decide = async (req: ApprovalRequest, decision: "approve" | "reject" | "request_revision") => {
    const next = data.map((r) =>
      r.id === req.id ? { ...r, status: decision === "approve" ? ("approved" as const) : decision === "reject" ? ("rejected" as const) : ("revisions_requested" as const) } : r
    );
    qc.setQueryData(["approval_requests"], next);
    toast.success(
      decision === "approve" ? `Approved: ${req.title}` : decision === "reject" ? `Rejected: ${req.title}` : `Revision requested: ${req.title}`,
      {
        description: decision === "approve" ? "Pipeline moved to Submitted" : decision === "reject" ? "Pipeline updated \u2014 proposal sent back" : "Revision requested \u2014 author notified",
        action: decision === "approve" ? { label: "View Pipeline \u2192", onClick: () => navigate("/pipeline") } : undefined,
      }
    );
    if (decision === "approve" || decision === "reject") {
      await handleApprovalDecision(req.id, decision === "approve" ? "approved" : "rejected", req.opportunity_id ?? "", req.title ?? "Unknown");
      qc.invalidateQueries({ queryKey: ["bid_pipeline"] });
      qc.invalidateQueries({ queryKey: ["proposals"] });
      qc.invalidateQueries({ queryKey: ["approval_requests"] });
      qc.invalidateQueries({ queryKey: ["activity_feed"] });
      qc.invalidateQueries({ queryKey: ["notifications"] });
    }
  };

  return (
    <motion.div className="space-y-5" variants={stagger} initial="hidden" animate="visible">
      <motion.div variants={fadeUp}>
        <PageHeader
          eyebrow="Module 05 \u00b7 Governance"
          title="Approval Queue"
          description="Bid/no-bid gates, pricing sign-offs, and final submission authorizations."
          actions={
            <>
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Button variant="outline" size="sm" className="gap-2 border-border/50 text-muted-foreground hover:bg-foreground/[0.04]">
                  <Filter className="h-3.5 w-3.5" /> Filter
                </Button>
              </motion.div>
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Button variant="outline" size="sm" className="gap-2 border-border/50 text-muted-foreground hover:bg-foreground/[0.04]">
                  <ArrowUpDown className="h-3.5 w-3.5" /> Sort
                </Button>
              </motion.div>
            </>
          }
        />
      </motion.div>

      {/* Status cards */}
      <motion.div variants={fadeUp} className="grid grid-cols-3 gap-3">
        <StatusBox label="Awaiting decision" count={counts.pending} color="#F59E0B" />
        <StatusBox label="Approved" count={counts.approved} color="#10B981" />
        <StatusBox label="Rejected" count={counts.rejected} color="#EF4444" />
      </motion.div>

      {/* Tabs */}
      <motion.div variants={fadeUp}>
        <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
          <TabsList className="bg-foreground/[0.04] border border-border/50">
            <TabsTrigger value="pending" className="data-[state=active]:bg-primary/[0.08] data-[state=active]:text-primary">Pending ({counts.pending})</TabsTrigger>
            <TabsTrigger value="approved" className="data-[state=active]:bg-[rgba(16,185,129,0.08)] data-[state=active]:text-[#10B981]">Approved ({counts.approved})</TabsTrigger>
            <TabsTrigger value="rejected" className="data-[state=active]:bg-[rgba(239,68,68,0.08)] data-[state=active]:text-[#EF4444]">Rejected ({counts.rejected})</TabsTrigger>
            <TabsTrigger value="all" className="data-[state=active]:bg-[rgba(255,255,255,0.06)] data-[state=active]:text-foreground">All</TabsTrigger>
          </TabsList>
        </Tabs>
      </motion.div>

      {/* List */}
      <motion.div variants={fadeUp} className="space-y-3">
        <AnimatePresence mode="popLayout">
          {filtered.length === 0 ? (
            <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <EmptyState
                icon={FileText}
                title={tab === "pending" ? "No pending approvals" : `No ${tab} items`}
                description={tab === "pending" ? "Proposals submitted via 'Lock & Route' will appear here for approval." : "Nothing to show for this filter."}
                action={tab === "pending" ? { label: "Go to Proposals", navigateTo: "/proposals", icon: FileText } : undefined}
                steps={tab === "pending" ? [
                  { number: 1, label: "Draft Proposal", done: true },
                  { number: 2, label: "Lock & Route", active: true },
                  { number: 3, label: "Approve" },
                  { number: 4, label: "Submit" },
                ] : undefined}
                className="py-10"
              />
            </motion.div>
          ) : filtered.map((r) => (
            <ApprovalRow key={r.id} req={r} onDecide={decide} />
          ))}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}

function StatusBox({ label, count, color }: { label: string; count: number; color: string }) {
  return (
    <motion.div
      whileHover={{ y: -2, boxShadow: `0 8px 30px -12px ${color}40` }}
      className="relative overflow-hidden rounded-xl border border-border/50 bg-[rgba(13,20,33,0.4)] p-4"
    >
      <div className="absolute top-0 left-0 w-20 h-20 opacity-15 pointer-events-none"
        style={{ background: `radial-gradient(circle at top left, ${color}, transparent 70%)` }} />
      <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#475569]">{label}</div>
      <div className="mt-1 font-display text-3xl font-semibold" style={{ color }}>{count}</div>
    </motion.div>
  );
}

function ApprovalRow({ req, onDecide }: { req: ApprovalRequest; onDecide: (r: ApprovalRequest, d: "approve" | "reject" | "request_revision") => void }) {
  const days = Math.max(0, Math.ceil((new Date(req.deadline).getTime() - Date.now()) / 86_400_000));
  const priority = PRIORITY[req.priority] ?? PRIORITY.low;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8, scale: 0.97 }}
      whileHover={{ borderColor: "rgba(99,179,237,0.35)", boxShadow: "0 4px 20px -8px rgba(56,189,248,0.15)" }}
      transition={{ type: "spring", stiffness: 200, damping: 24 }}
      className="rounded-xl border border-border/50 bg-card p-4 transition-colors"
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <span
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-mono text-[11px] tracking-wider ring-1"
            style={{ background: priority.bg, color: priority.color, borderColor: priority.color + "30" }}
          >
            <ShieldAlert className="h-3 w-3" />
            {priority.label}
          </span>
          <div className="min-w-0">
            <div className="truncate text-base font-semibold text-foreground">{req.title}</div>
            <div className="font-mono text-[10px] text-[#475569]">
              {req.approval_type} \u00b7 requested {new Date(req.created_at).toLocaleDateString()}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 md:flex md:items-center gap-3 md:gap-5">
          <div className="text-center">
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#475569]">Approver</div>
            <div className="mt-1 inline-flex items-center gap-1.5">
              <Avatar className="h-5 w-5 text-[9px]">
                <AvatarFallback className="bg-primary/[0.12] text-primary font-mono">
                  {req.required_approver.split(" ").map((p) => p[0]).slice(0, 2).join("")}
                </AvatarFallback>
              </Avatar>
              <span className="text-xs text-muted-foreground">{req.required_approver}</span>
            </div>
          </div>

          <div className="text-center">
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#475569]">Deadline</div>
            <div className={cn("mt-1 inline-flex items-center gap-1 font-mono text-xs", days <= 1 ? "text-[#EF4444]" : days <= 3 ? "text-[#F59E0B]" : "text-muted-foreground")}>
              <Clock className="h-3 w-3" /> {days}d
            </div>
          </div>

          <div className="text-center">
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#475569]">AI risk</div>
            <ScoreBadge score={100 - req.ai_risk_score} size="sm" className="mt-0.5" />
          </div>

          <div className="col-span-3 md:col-span-1 flex justify-end gap-1.5">
            {req.status === "pending" ? (
              <>
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Button size="sm" className="h-8 gap-1 bg-[rgba(239,68,68,0.08)] text-[#EF4444] hover:bg-[rgba(239,68,68,0.15)] ring-1 ring-[rgba(239,68,68,0.2)]" onClick={() => onDecide(req, "reject")}>
                    <X className="h-3.5 w-3.5" /> Reject
                  </Button>
                </motion.div>
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Button size="sm" className="h-8 gap-1 bg-[rgba(245,158,11,0.08)] text-[#F59E0B] hover:bg-[rgba(245,158,11,0.15)] ring-1 ring-[rgba(245,158,11,0.2)]" onClick={() => onDecide(req, "request_revision")}>
                    <Pencil className="h-3.5 w-3.5" /> Revise
                  </Button>
                </motion.div>
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Button size="sm" className="h-8 gap-1 bg-[rgba(16,185,129,0.08)] text-[#10B981] hover:bg-[rgba(16,185,129,0.15)] ring-1 ring-[rgba(16,185,129,0.2)]" onClick={() => onDecide(req, "approve")}>
                    <Check className="h-3.5 w-3.5" /> Approve
                  </Button>
                </motion.div>
                <Button size="sm" variant="ghost" className="h-8 text-[#475569] hover:text-muted-foreground hover:bg-foreground/[0.04]">
                  <MessageSquare className="h-3.5 w-3.5" />
                </Button>
              </>
            ) : (
              <span
                className="inline-flex items-center rounded-md px-2 py-1 font-mono text-[10px] uppercase tracking-wider ring-1"
                style={{
                  background: req.status === "approved" ? "rgba(16,185,129,0.08)" : req.status === "rejected" ? "rgba(239,68,68,0.08)" : "rgba(245,158,11,0.08)",
                  color: req.status === "approved" ? "#10B981" : req.status === "rejected" ? "#EF4444" : "#F59E0B",
                  borderColor: (req.status === "approved" ? "#10B981" : req.status === "rejected" ? "#EF4444" : "#F59E0B") + "30",
                }}
              >
                {req.status.replace("_", " ")}
              </span>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
