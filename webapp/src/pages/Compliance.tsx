import { PageHeader } from "@/components/shared/PageHeader";
import { motion } from "motion/react";
import { ShieldCheck, ShieldAlert, CheckCircle2, Clock, AlertTriangle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const stagger = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.06, delayChildren: 0.1 } } };
const fadeUp = { hidden: { opacity: 0, y: 14, filter: "blur(4px)" }, visible: { opacity: 1, y: 0, filter: "blur(0px)", transition: { type: "spring" as const, stiffness: 180, damping: 22 } } };

const FRAMEWORKS = [
  { name: "FAR/DFARS", status: "compliant", score: 96, color: "#10B981", items: 142, last: "Apr 24" },
  { name: "CMMC Level 2", status: "in_progress", score: 72, color: "#F59E0B", items: 110, last: "Apr 22" },
  { name: "FedRAMP Moderate", status: "action_needed", score: 45, color: "#EF4444", items: 325, last: "Apr 18" },
  { name: "NIST 800-171", status: "compliant", score: 91, color: "#10B981", items: 110, last: "Apr 23" },
  { name: "Section 508", status: "in_progress", score: 68, color: "#F59E0B", items: 48, last: "Apr 20" },
  { name: "CUI Handling", status: "compliant", score: 88, color: "#10B981", items: 32, last: "Apr 25" },
];

export default function Compliance() {
  return (
    <motion.div className="space-y-5" variants={stagger} initial="hidden" animate="visible">
      <motion.div variants={fadeUp}>
        <PageHeader
          eyebrow="Module 08 \u00b7 Assurance"
          title="Compliance Center"
          description="Real-time regulatory posture across FAR/DFARS, CMMC, FedRAMP, and NIST frameworks."
          actions={
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Button size="sm" className="gap-2 bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#080C14] font-semibold">
                <ShieldCheck className="h-3.5 w-3.5" /> Run full audit
              </Button>
            </motion.div>
          }
        />
      </motion.div>

      {/* Summary cards */}
      <motion.div variants={fadeUp} className="grid grid-cols-3 gap-3">
        <SummaryCard label="Fully compliant" count={FRAMEWORKS.filter(f => f.status === "compliant").length} color="#10B981" icon={CheckCircle2} />
        <SummaryCard label="In progress" count={FRAMEWORKS.filter(f => f.status === "in_progress").length} color="#F59E0B" icon={Clock} />
        <SummaryCard label="Action needed" count={FRAMEWORKS.filter(f => f.status === "action_needed").length} color="#EF4444" icon={AlertTriangle} />
      </motion.div>

      {/* Framework grid */}
      <motion.div variants={fadeUp} className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {FRAMEWORKS.map((fw) => (
          <motion.div
            key={fw.name}
            whileHover={{ y: -3, borderColor: "rgba(99,179,237,0.35)", boxShadow: "0 8px 30px -12px rgba(56,189,248,0.15)" }}
            className="glass rounded-xl p-5 relative overflow-hidden border border-border/50"
          >
            <div className="absolute top-0 left-0 w-20 h-20 opacity-15 pointer-events-none" style={{ background: `radial-gradient(circle at top left, ${fw.color}, transparent 70%)` }} />
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-base font-semibold text-foreground">{fw.name}</h3>
                <div className="font-mono text-[10px] text-[#475569] mt-0.5">{fw.items} controls \u00b7 last audit {fw.last}</div>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-lg" style={{ background: fw.color + "12" }}>
                <span className="font-display text-xl font-bold" style={{ color: fw.color }}>{fw.score}</span>
              </div>
            </div>

            {/* Progress bar */}
            <div className="mt-4 h-2 rounded-full bg-foreground/[0.04] overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${fw.score}%` }}
                transition={{ duration: 1, ease: [0.22, 1, 0.36, 1], delay: 0.3 }}
                className="h-full rounded-full"
                style={{ background: fw.color }}
              />
            </div>

            <div className="mt-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ring-1"
                style={{ background: fw.color + "12", color: fw.color, borderColor: fw.color + "30" }}>
                {fw.status === "compliant" ? <CheckCircle2 className="h-3 w-3" /> : fw.status === "in_progress" ? <Clock className="h-3 w-3" /> : <ShieldAlert className="h-3 w-3" />}
                {fw.status.replace("_", " ")}
              </span>
              <Button variant="ghost" size="sm" className="h-7 gap-1 text-[11px] text-primary hover:bg-primary/[0.08]">
                Details <ArrowRight className="h-3 w-3" />
              </Button>
            </div>
          </motion.div>
        ))}
      </motion.div>
    </motion.div>
  );
}

function SummaryCard({ label, count, color, icon: Icon }: { label: string; count: number; color: string; icon: typeof CheckCircle2 }) {
  return (
    <motion.div whileHover={{ y: -2 }} className="glass rounded-xl p-4 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-16 h-16 opacity-15 pointer-events-none" style={{ background: `radial-gradient(circle at top left, ${color}, transparent 70%)` }} />
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg" style={{ background: color + "15" }}>
          <Icon className="h-4 w-4" style={{ color }} />
        </div>
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#475569]">{label}</div>
          <div className="font-display text-2xl font-semibold" style={{ color }}>{count}</div>
        </div>
      </div>
    </motion.div>
  );
}
