import { useAgentRuns } from "@/hooks/useSupabaseData";
import { motion } from "motion/react";
import { formatDistanceToNow } from "date-fns";

const STATUS_CONFIG = {
  success: { icon: "\u2713", color: "#10B981", bg: "rgba(16,185,129,0.12)" },
  running: { icon: "\u25e6", color: "#38BDF8", bg: "rgba(56,189,248,0.12)", pulse: true },
  failed:  { icon: "\u2717", color: "#EF4444", bg: "rgba(239,68,68,0.12)" },
  queued:  { icon: "\u25cb", color: "#F59E0B", bg: "rgba(245,158,11,0.12)" },
} as const;

export function RecentAgentActivity() {
  const { data = [] } = useAgentRuns();

  return (
    <div className="glass rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-display text-sm font-semibold text-foreground">Agent Activity</h3>
          <p className="text-[11px] text-[#475569]">Sentinel AI subagent runs</p>
        </div>
        <span className="text-[14px] text-primary">\u2699</span>
      </div>
      <div className="space-y-1.5 max-h-[300px] overflow-y-auto pr-1">
        {data.slice(0, 8).map((r, i) => {
          const s = STATUS_CONFIG[r.status as keyof typeof STATUS_CONFIG] ?? STATUS_CONFIG.queued;
          return (
            <motion.div
              key={r.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06, type: "spring", stiffness: 200, damping: 24 }}
              whileHover={{ x: 3, backgroundColor: "hsl(var(--secondary))" }}
              className="card-surface rounded-lg p-2.5 cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                {/* Status icon */}
                <div
                  className="flex h-6 w-6 items-center justify-center rounded-md text-[11px] font-bold flex-shrink-0"
                  style={{ background: s.bg, color: s.color }}
                >
                  {"pulse" in s && s.pulse ? (
                    <motion.span
                      animate={{ opacity: [1, 0.4, 1] }}
                      transition={{ duration: 1.2, repeat: Infinity }}
                    >
                      {s.icon}
                    </motion.span>
                  ) : (
                    s.icon
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[12px] font-medium text-foreground">{r.agent_name}</span>
                    <span className="font-mono text-[10px] text-[#475569] whitespace-nowrap">
                      {formatDistanceToNow(new Date(r.created_at), { addSuffix: true })}
                    </span>
                  </div>
                  <div className="font-mono text-[10px] text-[#475569] mt-0.5">
                    <span className="text-primary">{r.run_type}</span>
                    {r.tokens_used > 0 ? ` \u00b7 ${(r.tokens_used / 1000).toFixed(1)}K tok` : ""}
                    {r.duration_ms > 0 ? ` \u00b7 ${(r.duration_ms / 1000).toFixed(1)}s` : ""}
                  </div>
                </div>
              </div>

              {r.output_summary && (
                <p className="mt-1.5 line-clamp-2 pl-[34px] text-[11px] text-muted-foreground/80">{r.output_summary}</p>
              )}
            </motion.div>
          );
        })}

        {data.length === 0 && (
          <div className="text-center py-6 text-[#475569] text-[12px]">
            <span className="block text-lg mb-1">\u2699</span>
            No agent runs yet
          </div>
        )}
      </div>
    </div>
  );
}
