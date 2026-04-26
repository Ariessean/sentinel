import { useNotifications } from "@/hooks/useSupabaseData";
import { motion, AnimatePresence } from "motion/react";
import { formatDistanceToNow } from "date-fns";

const SEV_CONFIG = {
  critical: { icon: "\u26a0", color: "#EF4444", bg: "rgba(239,68,68,0.12)" },
  warning:  { icon: "\u2b21", color: "#F59E0B", bg: "rgba(245,158,11,0.12)" },
  success:  { icon: "\u2713", color: "#10B981", bg: "rgba(16,185,129,0.12)" },
  info:     { icon: "\u25ce", color: "#38BDF8", bg: "rgba(56,189,248,0.12)" },
} as const;

export function LiveAlerts() {
  const { data = [] } = useNotifications();

  return (
    <div className="glass rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-display text-sm font-semibold text-foreground">Live AI Alerts</h3>
          <p className="text-[11px] text-[#475569]">Real-time signals from Sentinel AI</p>
        </div>
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#10B981]">
          <span className="pulse-dot" /> Live
        </span>
      </div>
      <div className="space-y-1.5 max-h-[320px] overflow-y-auto pr-1">
        <AnimatePresence mode="popLayout">
          {data.slice(0, 8).map((n, i) => {
            const sev = SEV_CONFIG[n.severity as keyof typeof SEV_CONFIG] ?? SEV_CONFIG.info;
            return (
              <motion.div
                key={n.id}
                layout
                initial={{ opacity: 0, x: 20, height: 0 }}
                animate={{ opacity: 1, x: 0, height: "auto" }}
                exit={{ opacity: 0, x: -20, height: 0 }}
                transition={{ type: "spring", stiffness: 280, damping: 26, delay: i * 0.06 }}
                whileHover={{ x: 3, backgroundColor: "hsl(var(--secondary))" }}
                className="rounded-lg cursor-pointer overflow-hidden"
                style={{
                  padding: "10px 12px",
                  borderLeft: `2px solid ${sev.color}`,
                  background: sev.bg,
                }}
              >
                <div className="flex items-start gap-2">
                  <span className="text-[13px] mt-0.5 flex-shrink-0" style={{ color: sev.color }}>{sev.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-sans text-[12px] font-semibold text-foreground truncate">{n.title}</span>
                      <span className="font-mono text-[10px] text-[#475569] flex-shrink-0">
                        {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate mt-0.5 leading-relaxed">{n.body}</p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {data.length === 0 && (
          <div className="text-center py-8 text-[#475569] text-[12px]">
            <span className="block text-lg mb-1">
              \u25ce
            </span>
            No alerts yet \u2014 run a scan to generate signals
          </div>
        )}
      </div>
    </div>
  );
}
