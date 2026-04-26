import { useOpportunities, useMatchScores, usePipeline } from "@/hooks/useSupabaseData";
import { useMemo, useRef } from "react";
import { motion, useInView } from "motion/react";
import { ScoreBadge } from "@/components/shared/ScoreBadge";
import { formatCurrency } from "@/components/shared/CountUp";

export function CriticalDeadlines() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  const { data: opps = [] } = useOpportunities();
  const { data: scores = [] } = useMatchScores();
  const { data: pipeline = [] } = usePipeline();

  const items = useMemo(() => {
    const inPipe = new Set(pipeline.filter((p) => !["awarded", "lost"].includes(p.stage)).map((p) => p.opportunity_id));
    const scoreById = new Map(scores.map((s) => [s.opportunity_id, s]));
    const now = Date.now();
    return opps
      .filter((o) => inPipe.has(o.id) || (scoreById.get(o.id)?.score ?? 0) > 70)
      .map((o) => ({
        opp: o,
        score: scoreById.get(o.id)?.score ?? 0,
        days: Math.max(0, Math.ceil((new Date(o.response_deadline).getTime() - now) / 86_400_000)),
      }))
      .sort((a, b) => a.days - b.days)
      .slice(0, 5);
  }, [opps, scores, pipeline]);

  return (
    <div ref={ref} className="glass rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-display text-sm font-semibold text-foreground">Critical Deadlines</h3>
          <p className="text-[11px] text-[#475569]">Sorted by time-to-close</p>
        </div>
        <span className="text-[14px] text-primary">\u23f1</span>
      </div>
      <div className="space-y-2">
        {items.map(({ opp, days, score }, i) => {
          const urgency = days <= 3 ? "critical" : days <= 7 ? "warning" : "ok";
          const urgencyColor = urgency === "critical" ? "#EF4444" : urgency === "warning" ? "#F59E0B" : "#38BDF8";
          return (
            <motion.div
              key={opp.id}
              initial={{ opacity: 0, x: -12 }}
              animate={inView ? { opacity: 1, x: 0 } : {}}
              transition={{ delay: i * 0.08, type: "spring", stiffness: 200, damping: 24 }}
              whileHover={{ x: 4, borderColor: "hsl(var(--primary) / 0.35)" }}
              className="flex items-center gap-3 rounded-lg border border-border/50 bg-[rgba(17,24,39,0.6)] p-3 cursor-pointer transition-colors"
            >
              {/* Days counter */}
              <div className="flex flex-col items-center justify-center rounded-lg border border-border/50 bg-popover px-2.5 py-1.5 min-w-[52px]">
                <span className="font-display text-lg font-bold leading-none" style={{ color: urgencyColor }}>
                  {days}
                </span>
                <span className="font-mono text-[9px] uppercase tracking-wider text-[#475569]">days</span>
              </div>

              {/* Title & meta */}
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-medium text-foreground">{opp.title}</div>
                <div className="font-mono text-[10px] text-[#475569] mt-0.5">
                  {opp.solicitation_number} \u00b7 {opp.department}
                </div>
              </div>

              {/* Score & value */}
              <div className="flex flex-col items-end gap-1 flex-shrink-0">
                <ScoreBadge score={score} size="sm" />
                <span className="font-mono text-[10px] text-[#475569]">{formatCurrency(opp.estimated_value)}</span>
              </div>

              {/* Critical pulse */}
              {urgency === "critical" && (
                <motion.div
                  className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full"
                  style={{ background: "#EF4444" }}
                  animate={{ scale: [1, 1.4, 1], opacity: [1, 0.5, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                />
              )}
            </motion.div>
          );
        })}

        {items.length === 0 && (
          <div className="text-center py-6 text-[#475569] text-[12px]">
            No active deadlines \u2014 add opportunities to the pipeline
          </div>
        )}
      </div>
    </div>
  );
}
