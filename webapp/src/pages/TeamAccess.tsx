import { useMemo } from "react";
import { motion } from "motion/react";
import { useTeam } from "@/hooks/useSupabaseData";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { UserPlus, Shield, Clock, Mail, CheckCircle2, AlertTriangle, Users, Loader2 } from "lucide-react";

const stagger = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.06, delayChildren: 0.1 } } };
const fadeUp = { hidden: { opacity: 0, y: 14, filter: "blur(4px)" }, visible: { opacity: 1, y: 0, filter: "blur(0px)", transition: { type: "spring" as const, stiffness: 180, damping: 22 } } };

const ROLE_STYLE: Record<string, { color: string; bg: string }> = {
  admin: { color: "#EF4444", bg: "rgba(239,68,68,0.10)" },
  manager: { color: "#F59E0B", bg: "rgba(245,158,11,0.10)" },
  analyst: { color: "#38BDF8", bg: "rgba(56,189,248,0.10)" },
  member: { color: "#A78BFA", bg: "rgba(167,139,250,0.10)" },
  viewer: { color: "#94A3B8", bg: "rgba(148,163,184,0.08)" },
};

export default function TeamAccess() {
  const { data: team, isLoading, isError, error } = useTeam();
  const members = team ?? [];

  const counts = useMemo(() => ({
    total: members.length,
    active: members.filter((m) => m.status === "active").length,
    pending: members.filter((m) => m.status === "invited").length,
  }), [members]);

  if (import.meta.env.DEV) {
    console.log("[TeamAccess] Supabase members:", members);
    if (isError) console.log("[TeamAccess] Query error:", error);
  }

  return (
    <motion.div className="space-y-5" variants={stagger} initial="hidden" animate="visible">
      <motion.div variants={fadeUp}>
        <PageHeader
          eyebrow="Module 09 \u00b7 Access Control"
          title="Team Access"
          description="Manage user roles, permissions, and clearance levels for the Sentinel platform."
          actions={
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Button size="sm" className="gap-2 bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#080C14] font-semibold">
                <UserPlus className="h-3.5 w-3.5" /> Invite member
              </Button>
            </motion.div>
          }
        />
      </motion.div>

      <motion.div variants={fadeUp} className="grid grid-cols-3 gap-3">
        <StatCard label="Total members" value={isLoading ? "\u2014" : counts.total} color="#38BDF8" icon={Shield} />
        <StatCard label="Active" value={isLoading ? "\u2014" : counts.active} color="#10B981" icon={CheckCircle2} />
        <StatCard label="Pending invite" value={isLoading ? "\u2014" : counts.pending} color="#F59E0B" icon={Clock} />
      </motion.div>

      <motion.div variants={fadeUp} className="glass rounded-xl overflow-hidden">
        {/* ── Loading state ── */}
        {isLoading && (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <Loader2 className="h-6 w-6 text-primary animate-spin" />
            <p className="text-sm text-muted-foreground font-mono">Loading team members from Supabase\u2026</p>
          </div>
        )}

        {/* ── Error state ── */}
        {!isLoading && isError && (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-500/10">
              <AlertTriangle className="h-6 w-6 text-red-400" />
            </div>
            <p className="text-sm font-medium text-foreground">Could not load team members.</p>
            <p className="text-xs text-muted-foreground font-mono max-w-md text-center">
              {(error as Error)?.message || "Supabase query failed. Check your connection and RLS policies."}
            </p>
          </div>
        )}

        {/* ── Empty state ── */}
        {!isLoading && !isError && members.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
              <Users className="h-6 w-6 text-primary" />
            </div>
            <p className="text-sm font-medium text-foreground">No team members found.</p>
            <p className="text-xs text-muted-foreground max-w-sm text-center">
              Invite your first team member to get started with Sentinel.
            </p>
          </div>
        )}

        {/* ── Team table ── */}
        {!isLoading && !isError && members.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/50 bg-[rgba(13,20,33,0.5)] text-left font-mono text-[10px] uppercase tracking-[0.14em] text-[#475569]">
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3 hidden md:table-cell">Clearance</th>
                  <th className="px-4 py-3 hidden lg:table-cell">Last active</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {members.map((m) => {
                  const roleKey = m.role?.toLowerCase() ?? "viewer";
                  const rs = ROLE_STYLE[roleKey] ?? ROLE_STYLE.viewer;
                  return (
                    <motion.tr
                      key={m.id}
                      whileHover={{ backgroundColor: "rgba(56,189,248,0.03)" }}
                      className="border-b border-border/30 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8 text-xs">
                            <AvatarFallback className="bg-primary/[0.12] text-primary font-mono">
                              {m.name.split(" ").map((p: string) => p[0]).slice(0, 2).join("").toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="font-medium text-foreground">{m.name}</div>
                            <div className="font-mono text-[10px] text-[#475569]">{m.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex rounded-md px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ring-1"
                          style={{ background: rs.bg, color: rs.color, borderColor: rs.color + "30" }}>
                          {m.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell font-mono text-[11px] text-muted-foreground">{m.clearance ?? "Unclassified"}</td>
                      <td className="px-4 py-3 hidden lg:table-cell font-mono text-[10px] text-[#475569]">&mdash;</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider"
                          style={{ color: m.status === "active" ? "#10B981" : m.status === "invited" ? "#F59E0B" : "#94A3B8" }}>
                          <span className="pulse-dot" style={{ color: m.status === "active" ? "#10B981" : m.status === "invited" ? "#F59E0B" : "#94A3B8" }} />
                          {m.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1">
                          <Button size="sm" variant="ghost" className="h-7 text-[11px] text-[#475569] hover:text-foreground hover:bg-foreground/[0.04]">
                            <Mail className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="sm" variant="ghost" className="h-7 text-[11px] text-[#475569] hover:text-foreground hover:bg-foreground/[0.04]">
                            Edit
                          </Button>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

function StatCard({ label, value, color, icon: Icon }: { label: string; value: number | string; color: string; icon: typeof Shield }) {
  return (
    <motion.div whileHover={{ y: -2, boxShadow: `0 8px 30px -12px ${color}40` }} className="glass rounded-xl p-4 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-16 h-16 opacity-15 pointer-events-none" style={{ background: `radial-gradient(circle at top left, ${color}, transparent 70%)` }} />
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg" style={{ background: color + "15" }}>
          <Icon className="h-4 w-4" style={{ color }} />
        </div>
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#475569]">{label}</div>
          <div className="font-display text-2xl font-semibold" style={{ color }}>{value}</div>
        </div>
      </div>
    </motion.div>
  );
}
