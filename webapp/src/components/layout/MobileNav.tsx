import { NavLink } from "react-router-dom";
import {
  LayoutDashboard, Radar, Workflow, FileText, CheckSquare, FolderLock,
  ShieldCheck, CalendarDays, Bot, Zap, Users, Settings2, X, Search, MessageSquare,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface MobileNavProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const NAV = [
  { to: "/", label: "Command Center", icon: LayoutDashboard },
  { to: "/scanner", label: "Opportunity Scanner", icon: Radar },
  { to: "/search-bids", label: "Search Bids", icon: Search },
  { to: "/pipeline", label: "Bid Pipeline", icon: Workflow },
  { to: "/proposals", label: "Proposal Workspace", icon: FileText },
  { to: "/approvals", label: "Approval Queue", icon: CheckSquare },
  { to: "/vault", label: "Document Vault", icon: FolderLock },
  { to: "/compliance", label: "Compliance", icon: ShieldCheck },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/agents", label: "Agent Logs", icon: Bot },
  { to: "/automations", label: "Automation Center", icon: Zap },
  { to: "/messages", label: "Messages", icon: MessageSquare },
  { to: "/team", label: "Team & Access", icon: Users },
  { to: "/admin", label: "Admin", icon: Settings2 },
];

export function MobileNav({ open, onOpenChange }: MobileNavProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 md:hidden">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={() => onOpenChange(false)}
      />

      {/* Panel */}
      <div className="absolute inset-y-0 left-0 w-72 border-r border-border bg-popover shadow-2xl animate-in slide-in-from-left duration-200">
        {/* Header */}
        <div className="flex min-h-14 items-center justify-between border-b border-border px-5 py-3">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-[#38BDF8] to-[#0EA5E9] flex items-center justify-center font-display text-sm font-extrabold text-[#080C14]">
              S
            </div>
            <div>
              <div className="font-display text-[13px] font-bold text-foreground tracking-[0.02em]">SENTINEL</div>
              <div className="font-sans text-[10px] text-[#475569] tracking-[0.08em]">FEDERAL GROUP</div>
            </div>
          </div>
          <button
            onClick={() => onOpenChange(false)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#475569] hover:text-foreground hover:bg-foreground/[0.04]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav Items */}
        <nav className="flex-1 overflow-y-auto px-2 py-3">
          <div className="mb-2 px-3 font-sans text-[10px] font-semibold uppercase tracking-[0.1em] text-[#475569]">
            Mission
          </div>
          <ul className="space-y-0.5">
            {NAV.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={to === "/"}
                  onClick={() => onOpenChange(false)}
                  className={({ isActive }) =>
                    cn(
                      "group relative flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-all",
                      "hover:bg-foreground/[0.04] hover:text-foreground",
                      isActive
                        ? "bg-primary/[0.08] text-primary"
                        : "text-muted-foreground"
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && <span className="absolute inset-y-1 left-0 w-0.5 rounded-full bg-[#38BDF8]" />}
                      <Icon className={cn("h-[14px] w-[14px] shrink-0", isActive ? "text-primary" : "text-[#475569]")} />
                      <span className="flex-1">{label}</span>
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {/* Status */}
        <div className="border-t border-border p-3">
          <div className="rounded-lg bg-[rgba(16,185,129,0.12)] p-3 ring-1 ring-[rgba(16,185,129,0.20)]">
            <div className="flex items-center gap-2">
              <span className="pulse-dot text-emerald-400" />
              <span className="font-mono text-[10px] font-bold tracking-[0.06em] text-emerald-400">
                SENTINEL AI ONLINE
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
