import { useEffect, useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Bell,
  Search,
  Sun,
  Moon,
  Menu,
  Sparkles,
  Command,
  User,
  Settings,
  Building2,
  LogOut,
  LogIn,
  CheckCheck,
  ArrowRight,
  Shield,
  Bot,
  FileText,
  AlertTriangle,
  Zap,
  Inbox,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { isSupabaseConfigured } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { useNotifications, getNotificationColor } from "@/hooks/useNotifications";
import { cn } from "@/lib/utils";

interface TopBarProps {
  onMobileMenu?: () => void;
}

function getInitials(name: string | undefined | null, email: string | undefined | null): string {
  if (name && name.trim()) {
    return name
      .split(" ")
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }
  if (email) return email[0].toUpperCase();
  return "?";
}

const NOTIF_ICONS: Record<string, typeof Bell> = {
  opportunity: Zap,
  proposal: FileText,
  approval: AlertTriangle,
  compliance: Shield,
  system: Settings,
  agent: Bot,
};

export function TopBar({ onMobileMenu }: TopBarProps) {
  const { user, profile, signOut } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const navigate = useNavigate();

  const [theme, setTheme] = useState<"dark" | "light">(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("theme");
      if (stored === "light") return "light";
    }
    return "dark";
  });
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "light") {
      root.classList.add("light");
    } else {
      root.classList.remove("light");
    }
    localStorage.setItem("theme", theme);
  }, [theme]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const displayName = profile?.full_name || user?.email || "Operator";
  const displayTitle = profile?.job_title || profile?.role || "";
  const displayOrg = profile?.company_name || "";

  return (
    <header className="z-30 flex min-h-14 shrink-0 items-center gap-3 border-b border-border bg-popover px-4 py-[5px] md:px-6">
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden text-[#475569] hover:text-foreground"
        onClick={onMobileMenu}
      >
        <Menu className="h-5 w-5" />
      </Button>

      <div className="hidden md:flex items-center gap-2 font-mono text-[11px] tracking-[0.06em]">
        <span className="pulse-dot text-emerald-400" />
        <span className="font-semibold text-emerald-400">{isSupabaseConfigured ? "SUPABASE LIVE" : "DEMO MODE"}</span>
        <span className="text-[#475569]">/</span>
        <span className="text-[#475569]">
          {new Date()
            .toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric" })
            .toUpperCase()}
        </span>
      </div>

      <div className="ml-auto flex flex-1 max-w-md items-center">
        <div className="relative w-full">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]" />
          <Input
            placeholder="Search opportunities, proposals, agencies, NAICS..."
            className="pl-10 pr-20 h-8 bg-card border-border font-sans text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-primary/35 focus:ring-1 focus:ring-primary/25 rounded-lg"
          />
          <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 hidden md:flex items-center gap-1 rounded border border-border bg-popover px-1.5 py-0.5 font-mono text-[10px] text-[#475569]">
            <Command className="h-3 w-3" /> K
          </kbd>
        </div>
      </div>

      <div className="ml-2 flex items-center gap-1">
        {/* AI shortcut */}
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-[#475569] hover:text-primary hover:bg-primary/[0.08]"
          title="AI Assistant"
        >
          <Sparkles className="h-4 w-4 text-primary" />
        </Button>

        {/* Notifications bell */}
        <div ref={notifRef} className="relative">
          <Button
            variant="ghost"
            size="icon"
            className="relative h-8 w-8 text-[#475569] hover:text-foreground hover:bg-foreground/[0.04]"
            onClick={() => {
              setNotifOpen(!notifOpen);
              setProfileOpen(false);
            }}
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white ring-2 ring-background">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </Button>

          {notifOpen && (
            <div className="absolute right-0 top-full mt-2 w-96 rounded-xl border border-border bg-card/95 shadow-2xl backdrop-blur-xl z-50 overflow-hidden">
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <div className="flex items-center gap-2">
                  <Bell className="h-4 w-4 text-primary" />
                  <span className="font-display text-sm font-semibold text-foreground">Notifications</span>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-400">
                      {unreadCount} new
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllAsRead}
                    className="flex items-center gap-1 text-[10px] font-mono text-primary hover:text-primary/80 transition"
                  >
                    <CheckCheck className="h-3 w-3" /> Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 px-6 text-center">
                    <Inbox className="h-8 w-8 text-[#475569]/40 mb-3" />
                    <p className="text-sm text-muted-foreground">No notifications yet.</p>
                    <p className="text-[11px] text-[#475569] mt-1 max-w-[260px]">
                      Sentinel will alert you when opportunities, approvals, or system events
                      require attention.
                    </p>
                  </div>
                ) : (
                  notifications.slice(0, 20).map((n) => {
                    const Icon = NOTIF_ICONS[n.type] || Bell;
                    const colorClass = getNotificationColor(n.type);
                    return (
                      <button
                        key={n.id}
                        onClick={() => markAsRead(n.id)}
                        className={cn(
                          "flex w-full items-start gap-3 px-4 py-3 text-left transition border-b border-border/30 last:border-0 hover:bg-secondary",
                          !n.read && "bg-[rgba(56,189,248,0.03)]"
                        )}
                      >
                        <div className={cn("mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md", colorClass)}>
                          <Icon className="h-3.5 w-3.5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className={cn("text-xs font-medium truncate", !n.read ? "text-foreground" : "text-muted-foreground")}>
                              {n.title}
                            </span>
                            {!n.read && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#38BDF8]" />}
                          </div>
                          <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2">{n.message}</p>
                          <span className="text-[10px] font-mono text-[#475569] mt-1 block">
                            {new Date(n.created_at).toLocaleString("en-US", {
                              month: "short",
                              day: "numeric",
                              hour: "numeric",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {notifications.length > 0 && (
                <div className="border-t border-border px-4 py-2.5">
                  <button
                    onClick={() => {
                      setNotifOpen(false);
                      navigate("/notifications");
                    }}
                    className="flex w-full items-center justify-center gap-1.5 text-[11px] font-mono text-primary hover:text-primary/80 transition"
                  >
                    View all notifications <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Theme toggle */}
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-[#475569] hover:text-foreground hover:bg-foreground/[0.04]"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          title="Toggle theme"
        >
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>

        {/* Profile chip */}
        <div ref={profileRef} className="relative ml-1">
          {user ? (
            <button
              onClick={() => {
                setProfileOpen(!profileOpen);
                setNotifOpen(false);
              }}
              className="flex items-center gap-2 rounded-lg border border-border bg-card px-2 py-1.5 transition hover:bg-secondary hover:border-primary/35"
            >
              <Avatar className="h-7 w-7">
                {profile?.avatar_url && <AvatarImage src={profile.avatar_url} />}
                <AvatarFallback className="bg-gradient-to-br from-[#38BDF8] to-[#0EA5E9] text-[#080C14] font-mono text-xs font-bold">
                  {getInitials(profile?.full_name, user.email)}
                </AvatarFallback>
              </Avatar>
              <div className="hidden md:flex flex-col leading-tight">
                <span className="text-xs font-medium text-foreground">{profile?.full_name || user.email}</span>
                {(displayTitle || displayOrg) && (
                  <span className="font-mono text-[10px] text-[#475569]">
                    {[displayTitle, displayOrg].filter(Boolean).join(" / ")}
                  </span>
                )}
              </div>
            </button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              className="gap-2 border-border text-muted-foreground hover:text-foreground hover:bg-foreground/[0.04]"
              onClick={() => navigate("/login")}
            >
              <LogIn className="h-3.5 w-3.5" /> Sign In
            </Button>
          )}

          {profileOpen && user && (
            <div className="absolute right-0 top-full mt-2 w-56 rounded-xl border border-border bg-card/95 shadow-2xl backdrop-blur-xl z-50 overflow-hidden">
              <div className="border-b border-border px-4 py-3">
                <p className="text-sm font-medium text-foreground truncate">{profile?.full_name || user.email}</p>
                <p className="text-[11px] text-[#475569] truncate">{user.email}</p>
              </div>
              <div className="py-1">
                <DropdownLink
                  icon={User}
                  label="View Profile"
                  onClick={() => { setProfileOpen(false); navigate("/settings/profile"); }}
                />
                <DropdownLink
                  icon={Settings}
                  label="Account Settings"
                  onClick={() => { setProfileOpen(false); navigate("/settings/profile"); }}
                />
                <DropdownLink
                  icon={Building2}
                  label="Organization Settings"
                  onClick={() => { setProfileOpen(false); navigate("/admin"); }}
                />
              </div>
              <div className="border-t border-border py-1">
                <DropdownLink
                  icon={LogOut}
                  label="Sign Out"
                  destructive
                  onClick={() => { setProfileOpen(false); signOut(); }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

function DropdownLink({
  icon: Icon,
  label,
  onClick,
  destructive,
}: {
  icon: typeof User;
  label: string;
  onClick: () => void;
  destructive?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2.5 px-4 py-2 text-sm transition",
        destructive
          ? "text-rose-400 hover:bg-rose-400/10"
          : "text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground"
      )}
    >
      <Icon className="h-4 w-4 text-[#475569]" />
      {label}
    </button>
  );
}
