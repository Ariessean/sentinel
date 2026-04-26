import { useOpportunities, useMatchScores } from "@/hooks/useSupabaseData";
import { useMemo, useRef } from "react";
import { motion, useInView } from "motion/react";
import { ScoreBadge } from "@/components/shared/ScoreBadge";
import { formatCurrency } from "@/components/shared/CountUp";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

export function TopOpportunities() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  const { data: opps = [] } = useOpportunities();
  const { data: scores = [] } = useMatchScores();

  const top = useMemo(() => {
    const scoreMap = new Map(scores.map((s) => [s.opportunity_id, s]));
    return opps
      .map((o) => ({ opp: o, match: scoreMap.get(o.id) }))
      .filter((x) => x.match)
      .sort((a, b) => (b.match?.score ?? 0) - (a.match?.score ?? 0))
      .slice(0, 5);
  }, [opps, scores]);

  return (
    <div ref={ref} className="glass rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-display text-sm font-semibold text-foreground">Top Opportunities by AI Score</h3>
          <p className="text-[11px] text-[#475569]">Highest signal-to-effort ratio</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="text-primary hover:text-primary/80 hover:bg-primary/[0.08]"
          asChild
        >
          <Link to="/scanner">
            View all <ArrowRight className="ml-1 h-3 w-3" />
          </Link>
        </Button>
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
        {top.map(({ opp, match }, i) => (
          <motion.div
            key={opp.id}
            initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
            animate={inView ? { opacity: 1, y: 0, filter: "blur(0px)" } : {}}
            transition={{ delay: i * 0.08, type: "spring", stiffness: 180, damping: 22 }}
            whileHover={{
              y: -3,
              borderColor: "hsl(var(--primary) / 0.35)",
              boxShadow: "0 0 20px hsl(var(--primary) / 0.15)",
            }}
            className="group relative overflow-hidden rounded-xl border border-border/50 bg-card p-4 cursor-pointer"
          >
            {/* Top edge glow */}
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[rgba(56,189,248,0.4)] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

            {/* Radial glow */}
            <div className="pointer-events-none absolute top-0 left-0 h-16 w-16 glow-tl" />

            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-primary">
                {opp.department.split(" ").slice(-1)[0].toUpperCase()}
              </span>
              <ScoreBadge score={match?.score ?? 0} size="sm" />
            </div>

            <h4 className="mt-2 line-clamp-2 text-[13px] font-medium leading-snug text-foreground">{opp.title}</h4>
            <div className="mt-1.5 font-mono text-[10px] text-[#475569]">{opp.solicitation_number}</div>

            <div className="mt-3 flex items-end justify-between">
              <div>
                <div className="font-mono text-[18px] font-semibold text-foreground">{formatCurrency(opp.estimated_value)}</div>
                <div className="font-mono text-[10px] text-[#475569]">ceiling</div>
              </div>
              <motion.div
                whileHover={{ scale: 1.15, rotate: 8 }}
                whileTap={{ scale: 0.9 }}
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/[0.08] text-primary text-[12px]"
              >
                \u2728
              </motion.div>
            </div>
          </motion.div>
        ))}

        {top.length === 0 && (
          <div className="col-span-full text-center py-8 text-[#475569] text-[12px]">
            Run AI Match to score opportunities
          </div>
        )}
      </div>
    </div>
  );
}
