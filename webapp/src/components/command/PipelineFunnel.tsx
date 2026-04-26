import { usePipeline, useOpportunities } from "@/hooks/useSupabaseData";
import { useMemo, useRef } from "react";
import { motion, useInView } from "motion/react";
import { STAGES } from "@/lib/mockData";
import { formatCurrency } from "@/components/shared/CountUp";
import type { Stage } from "@/lib/types";

const STAGE_LABEL: Record<Stage, string> = {
  qualified: "Qualified",
  pursuit: "Pursuit",
  drafting: "Drafting",
  review: "Review",
  submitted: "Submitted",
  awarded: "Awarded",
  lost: "Lost",
};

const STAGE_COLOR: Record<Stage, string> = {
  qualified: "#38BDF8",
  pursuit: "#38BDF8",
  drafting: "#A78BFA",
  review: "#F59E0B",
  submitted: "#10B981",
  awarded: "#10B981",
  lost: "#EF4444",
};

export function PipelineFunnel() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  const { data: pipeline = [] } = usePipeline();
  const { data: opps = [] } = useOpportunities();

  const data = useMemo(() => {
    const oppById = new Map(opps.map((o) => [o.id, o]));
    return STAGES.filter((s) => s !== "lost").map((stage) => {
      const items = pipeline.filter((p) => p.stage === stage);
      const value = items.reduce((s, p) => s + (oppById.get(p.opportunity_id)?.estimated_value ?? 0), 0);
      return { stage, count: items.length, value };
    });
  }, [pipeline, opps]);

  const max = Math.max(...data.map((d) => d.value), 1);

  return (
    <div ref={ref} className="glass rounded-xl p-5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-sm font-semibold text-foreground">Pipeline Health</h3>
          <p className="text-[11px] text-[#475569]">Stage-weighted value</p>
        </div>
        <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-primary">
          {pipeline.length} bids
        </span>
      </div>
      <div className="mt-5 space-y-3">
        {data.map((d, i) => {
          const pct = (d.value / max) * 100;
          const color = STAGE_COLOR[d.stage];
          return (
            <motion.div
              key={d.stage}
              className="group"
              whileHover={{ x: 4 }}
              transition={{ type: "spring", stiffness: 300, damping: 24 }}
            >
              <div className="flex items-center justify-between text-[12px] mb-1.5">
                <span className="font-sans font-medium text-muted-foreground">{STAGE_LABEL[d.stage]}</span>
                <span className="font-mono text-[11px]">
                  <span className="text-foreground">{formatCurrency(d.value)}</span>
                  <span className="text-[#475569]"> \u00b7 {d.count}</span>
                </span>
              </div>
              <div className="h-[7px] overflow-hidden rounded-full bg-foreground/[0.04]">
                <motion.div
                  className="h-full rounded-full"
                  style={{
                    background: `linear-gradient(90deg, ${color}, ${color}aa)`,
                    boxShadow: `0 0 12px ${color}33`,
                  }}
                  initial={{ width: 0 }}
                  animate={inView ? { width: `${Math.max(pct, 4)}%` } : { width: 0 }}
                  transition={{ duration: 1, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
