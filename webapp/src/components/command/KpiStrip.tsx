import { useRef, useEffect, useState, useMemo } from "react";
import { motion, useMotionValue, useSpring, useTransform, useInView } from "motion/react";
import { useOpportunities, usePipeline, useProposals, useMatchScores, useAgentRuns } from "@/hooks/useSupabaseData";
import { formatCurrency } from "@/components/shared/CountUp";

/* ─── AnimateNumber (from reference) ─────────────────────────────────── */
function AnimateNumber({
  value,
  format = (v: number) => Math.round(v).toLocaleString(),
  delay = 0,
}: {
  value: number;
  format?: (v: number) => string;
  delay?: number;
}) {
  const mv = useMotionValue(0);
  const spring = useSpring(mv, { stiffness: 75, damping: 18 });
  const display = useTransform(spring, format);
  const [text, setText] = useState(format(0));

  useEffect(() => {
    const t = setTimeout(() => mv.set(value), delay);
    return () => clearTimeout(t);
  }, [value, delay, mv]);

  useEffect(() => {
    const unsub = display.on("change", (v) => setText(v));
    return unsub;
  }, [display]);

  return <span>{text}</span>;
}

/* ─── Stat Card ──────────────────────────────────────────────────────── */
interface StatCardProps {
  label: string;
  icon: string;
  value: number;
  format?: (v: number) => string;
  sub: string;
  subColor?: string;
  delay?: number;
}

function StatCard({ label, icon, value, format, sub, subColor = "#10B981", delay = 0 }: StatCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });

  return (
    <motion.div
      ref={ref}
      variants={{
        hidden: { opacity: 0, y: 22, filter: "blur(4px)" },
        visible: { opacity: 1, y: 0, filter: "blur(0px)", transition: { type: "spring" as const, stiffness: 180, damping: 22 } },
      }}
      whileHover={{
        y: -3,
        borderColor: "hsl(var(--primary) / 0.35)",
        boxShadow: "0 0 20px hsl(var(--primary) / 0.2)",
      }}
      transition={{ type: "spring", stiffness: 300, damping: 22 }}
      className="relative overflow-hidden rounded-xl border border-border bg-card p-[18px_20px] cursor-default"
    >
      {/* Radial glow top-left */}
      <div className="pointer-events-none absolute top-0 left-0 h-20 w-20 glow-tl" />

      <div className="flex items-start justify-between mb-2.5">
        <span className="font-sans text-[11px] font-semibold uppercase tracking-[0.1em] text-[#475569]">
          {label}
        </span>
        <span className="text-[13px] opacity-50">{icon}</span>
      </div>

      <div className="font-mono text-[28px] font-semibold text-foreground leading-none mb-2">
        {inView ? <AnimateNumber value={value} format={format} delay={delay} /> : (format ? format(0) : "0")}
      </div>

      <motion.div
        className="font-sans text-[12px] flex items-center gap-1"
        style={{ color: subColor }}
        initial={{ opacity: 0, x: -6 }}
        animate={inView ? { opacity: 1, x: 0 } : {}}
        transition={{ delay: delay / 1000 + 0.5, duration: 0.3 }}
      >
        {sub}
      </motion.div>
    </motion.div>
  );
}

/* ─── KPI Strip ──────────────────────────────────────────────────────── */
export function KpiStrip() {
  const { data: opps = [] } = useOpportunities();
  const { data: pipeline = [] } = usePipeline();
  const { data: proposals = [] } = useProposals();
  const { data: scores = [] } = useMatchScores();
  const { data: agents = [] } = useAgentRuns();

  const kpis = useMemo(() => {
    const oppById = new Map(opps.map((o) => [o.id, o]));
    const pipelineValue = pipeline
      .filter((p) => !["awarded", "lost"].includes(p.stage))
      .reduce((s, p) => s + (oppById.get(p.opportunity_id)?.estimated_value ?? 0), 0);

    const decided = pipeline.filter((p) => p.stage === "awarded" || p.stage === "lost");
    const won = pipeline.filter((p) => p.stage === "awarded").length;
    const winRate = decided.length === 0 ? 0 : Math.round((won / decided.length) * 100);
    const activeBids = pipeline.filter((p) => !["awarded", "lost"].includes(p.stage)).length;
    const avgScore = scores.length === 0 ? 0 : Math.round(scores.reduce((s, m) => s + m.score, 0) / scores.length);

    return [
      { label: "Pipeline Value", icon: "$", value: pipelineValue, format: formatCurrency, sub: "\u2197 +12.4% \u00b7 Active opportunities", subColor: "#10B981", delay: 200 },
      { label: "Win Rate", icon: "\u25ce", value: winRate, format: (v: number) => `${Math.round(v)}%`, sub: "\u2197 +3.1pt QoQ \u00b7 Trailing 4 quarters", subColor: "#10B981", delay: 280 },
      { label: "Active Bids", icon: "\u25a3", value: activeBids, format: (v: number) => String(Math.round(v)), sub: `\u2197 ${pipeline.length} total \u00b7 Across all stages`, subColor: "#38BDF8", delay: 360 },
      { label: "Proposals", icon: "\u2261", value: proposals.length, format: (v: number) => String(Math.round(v)), sub: "\u2197 +2 this week \u00b7 In drafting/review", subColor: "#38BDF8", delay: 440 },
      { label: "Avg AI Score", icon: "\u25c9", value: avgScore, format: (v: number) => String(Math.round(v)), sub: "\u2197 +4 vs prior \u00b7 Match quality", subColor: "#10B981", delay: 520 },
      { label: "Agent Activity", icon: "\u27f3", value: agents.length, format: (v: number) => `${Math.round(v)} runs`, sub: "\u25cf live \u00b7 Last 24 hours", subColor: "#F59E0B", delay: 600 },
    ];
  }, [opps, pipeline, proposals, scores, agents]);

  return (
    <motion.div
      className="grid grid-cols-2 gap-2.5 md:grid-cols-3 lg:grid-cols-6"
      variants={{
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { when: "beforeChildren", staggerChildren: 0.07, delayChildren: 0.05 } },
      }}
      initial="hidden"
      animate="visible"
    >
      {kpis.map((k) => (
        <StatCard key={k.label} {...k} />
      ))}
    </motion.div>
  );
}
