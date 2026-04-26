import { NavLink, useLocation } from "react-router-dom";
import { LayoutDashboard, Radar, Workflow, FileText, CheckSquare, Menu } from "lucide-react";
import { cn } from "@/lib/utils";

interface BottomNavProps { onMenuOpen: () => void }

const TABS = [
  { to: "/", icon: LayoutDashboard, label: "Command" },
  { to: "/scanner", icon: Radar, label: "Scanner" },
  { to: "/pipeline", icon: Workflow, label: "Pipeline" },
  { to: "/proposals", icon: FileText, label: "Proposals" },
  { to: "/approvals", icon: CheckSquare, label: "Approvals" },
];

export function BottomNav({ onMenuOpen }: BottomNavProps) {
  const loc = useLocation();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 md:hidden">
      <div className="mx-3 mb-3 flex items-center justify-around rounded-2xl border border-border bg-popover/90 px-1 py-2 shadow-2xl backdrop-blur-xl">
        {TABS.map(({ to, icon: Icon, label }) => {
          const active = loc.pathname === to || (to !== "/" && loc.pathname.startsWith(to));
          return (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className="flex flex-col items-center gap-0.5 px-2"
            >
              <div className={cn(
                "flex h-8 w-8 items-center justify-center rounded-lg transition-all",
                active ? "bg-primary/[0.12] text-primary" : "text-muted-foreground/60"
              )}>
                <Icon className="h-[18px] w-[18px]" />
              </div>
              <span className={cn(
                "font-sans text-[10px] transition-colors",
                active ? "text-primary font-semibold" : "text-muted-foreground/60"
              )}>{label}</span>
            </NavLink>
          );
        })}
        <button onClick={onMenuOpen} className="flex flex-col items-center gap-0.5 px-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground/60">
            <Menu className="h-[18px] w-[18px]" />
          </div>
          <span className="font-sans text-[10px] text-muted-foreground/60">More</span>
        </button>
      </div>
    </nav>
  );
}
