import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Radar,
  Workflow,
  FileText,
  CheckSquare,
  FolderLock,
  ShieldCheck,
  CalendarDays,
  Bot,
  Zap,
  Users,
  Settings2,
  ChevronLeft,
  ChevronRight,
  Search,
  MessageSquare,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useOpportunities, usePipeline, useApprovals, useProposals } from "@/hooks/useSupabaseData";

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const { data: opps = [] } = useOpportunities();
  const { data: pipeline = [] } = usePipeline();
  const { data: approvals = [] } = useApprovals();
  const { data: proposals = [] } = useProposals();

  const pendingApprovals = approvals.filter(a => a.status === "pending").length;
  const activePipeline = pipeline.length;
  const draftProposals = proposals.filter(p => p.status === "draft").length;

  const NAV: { to: string; label: string; icon: typeof LayoutDashboard; badge?: string; tone?: string }[] = [
    { to: "/", label: "Command Center", icon: LayoutDashboard },
    { to: "/scanner", label: "Opportunity Scanner", icon: Radar, badge: opps.length > 0 ? String(opps.length) : undefined },
    { to: "/search-bids", label: "Search Bids", icon: Search },
    { to: "/pipeline", label: "Bid Pipeline", icon: Workflow, badge: activePipeline > 0 ? String(activePipeline) : undefined },
    { to: "/proposals", label: "Proposal Workspace", icon: FileText, badge: draftProposals > 0 ? `${draftProposals} draft${draftProposals !== 1 ? "s" : ""}` : undefined },
    { to: "/approvals", label: "Approval Queue", icon: CheckSquare, badge: pendingApprovals > 0 ? String(pendingApprovals) : undefined, tone: pendingApprovals > 0 ? "amber" : undefined },
    { to: "/vault", label: "Document Vault", icon: FolderLock },
    { to: "/compliance", label: "Compliance", icon: ShieldCheck },
    { to: "/calendar", label: "Calendar", icon: CalendarDays },
    { to: "/agents", label: "Agent Logs", icon: Bot },
    { to: "/automations", label: "Automation Center", icon: Zap },
    { to: "/messages", label: "Messages", icon: MessageSquare },
    { to: "/team", label: "Team & Access", icon: Users },
    { to: "/admin", label: "Admin", icon: Settings2 },
  ];

  return (
    <aside
      style={{ width: collapsed ? 62 : 260 }}
      className="hidden md:flex relative z-20 shrink-0 h-screen flex-col overflow-hidden border-r border-border bg-popover text-muted-foreground transition-[width] duration-300 ease-out"
    >
      {/* Logo + toggle */}
      <div className="flex h-14 items-center border-b border-border px-3 gap-2">
        {!collapsed ? (
          <>
            <div className="flex-1 min-w-0">
              <img
                src="/sentinel-logo-dark.png"
                alt="Sentinel Federal Group"
                className="h-9 w-auto object-contain object-left"
              />
            </div>
            <button
              onClick={onToggle}
              className="shrink-0 flex h-7 w-7 items-center justify-center rounded-md border border-border bg-muted/40 text-muted-foreground transition hover:bg-muted hover:text-foreground hover:border-primary/40"
              aria-label="Collapse sidebar"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          </>
        ) : (
          <button
            onClick={onToggle}
            className="mx-auto flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg transition hover:opacity-80"
            aria-label="Expand sidebar"
          >
            <img
              src="/sentinel-logo-dark.png"
              alt="Sentinel"
              className="h-9 w-[180px] object-cover object-left"
            />
          </button>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-2 py-4">
        <div className={cn("mb-2 px-3 font-sans text-[10px] font-semibold uppercase tracking-[0.1em] text-[#475569]", collapsed && "opacity-0")}>
          Mission
        </div>
        <ul className="space-y-0.5">
          {NAV.map(({ to, label, icon: Icon, badge, tone }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === "/"}
                className={({ isActive }) =>
                  cn(
                    "group relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-all",
                    "hover:bg-foreground/[0.04] hover:text-foreground",
                    isActive
                      ? "bg-primary/[0.08] text-primary"
                      : "text-muted-foreground"
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive ? (
                      <span className="absolute inset-y-1 left-0 w-0.5 rounded-full bg-[#38BDF8]" />
                    ) : null}
                    <Icon className={cn("h-[14px] w-[14px] shrink-0", isActive ? "text-primary" : "text-[#475569] group-hover:text-muted-foreground")} />
                    {!collapsed ? (
                      <>
                        <span className="flex-1 truncate">{label}</span>
                        {badge ? (
                          <span className={cn(
                            "ml-auto rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold ring-1",
                            tone === "amber"
                              ? "bg-[rgba(245,158,11,0.12)] text-[#F59E0B] ring-[rgba(245,158,11,0.25)]"
                              : "bg-primary/[0.12] text-primary ring-[rgba(99,179,237,0.35)]"
                          )}>
                            {badge}
                          </span>
                        ) : null}
                      </>
                    ) : (
                      badge ? (
                        <span className={cn(
                          "absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full",
                          tone === "amber" ? "bg-[#F59E0B]" : "bg-[#38BDF8]"
                        )} />
                      ) : null
                    )}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Status bar */}
      <div className="border-t border-border px-3 py-3">
        {!collapsed ? (
          <div className="rounded-lg bg-[rgba(16,185,129,0.12)] p-3 ring-1 ring-[rgba(16,185,129,0.20)]">
            <div className="flex items-center gap-2">
              <span className="pulse-dot text-emerald-400" />
              <span className="font-mono text-[10px] font-bold tracking-[0.06em] text-emerald-400">
                SENTINEL AI ONLINE
              </span>
            </div>
            <div className="mt-1.5 font-sans text-[10px] text-[#475569]">
              {opps.length} opps &middot; {activePipeline} in pipeline &middot; {pendingApprovals} pending
            </div>
          </div>
        ) : (
          <div className="flex justify-center">
            <span className="pulse-dot text-emerald-400" />
          </div>
        )}
      </div>

    </aside>
  );
}
