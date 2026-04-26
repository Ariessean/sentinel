import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import {
  ChevronLeft, ChevronRight, Clock, AlertTriangle, FileText,
  Calendar, Plus, Shield, Users, Target, CheckCircle2,
  Zap, Send as SendIcon, X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useOpportunities, usePipeline } from "@/hooks/useSupabaseData";
import type { Opportunity, BidPipelineItem } from "@/lib/types";
import {
  startOfMonth, endOfMonth, eachDayOfInterval, format, isSameMonth,
  isSameDay, addMonths, subMonths, isToday, startOfWeek, endOfWeek,
  addDays, differenceInCalendarDays, isThisWeek, startOfDay, addHours,
} from "date-fns";

/* ── Animations ─────────────────────────────────────────────────────── */
const stagger = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.03, delayChildren: 0.05 } } };
const fadeUp  = { hidden: { opacity: 0, y: 10 }, visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 200, damping: 24 } } };

/* ── Types ──────────────────────────────────────────────────────────── */
type Severity = "critical" | "review" | "milestone" | "awarded";
type CalEvent = { id: string; title: string; date: Date; severity: Severity; type: string; agency?: string; owner?: string; stage?: string; time?: string };
type ViewMode = "month" | "week" | "agenda";
type FilterKey = "all" | "critical" | "thisWeek" | "mine" | "compliance";
type OpsTab = "agenda" | "critical" | "upcoming" | "compliance" | "actions";

const SEV: Record<Severity, { label: string; dot: string; bg: string; text: string; border: string }> = {
  critical:  { label: "Critical",  dot: "bg-red-500",     bg: "bg-red-500/10",     text: "text-red-600 dark:text-red-400",         border: "border-red-500/20" },
  review:    { label: "Review",    dot: "bg-amber-500",   bg: "bg-amber-500/10",   text: "text-amber-600 dark:text-amber-400",     border: "border-amber-500/20" },
  milestone: { label: "Milestone", dot: "bg-primary",     bg: "bg-primary/10",     text: "text-primary",                           border: "border-primary/20" },
  awarded:   { label: "Awarded",   dot: "bg-emerald-500", bg: "bg-emerald-500/10", text: "text-emerald-600 dark:text-emerald-400", border: "border-emerald-500/20" },
};

const STAGE_BADGES: Record<string, { label: string; color: string }> = {
  capture:    { label: "Capture",    color: "text-violet-600 dark:text-violet-400 bg-violet-500/10 border-violet-500/20" },
  proposal:   { label: "Proposal",   color: "text-primary bg-primary/10 border-primary/20" },
  review:     { label: "Review",     color: "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20" },
  submission: { label: "Submission", color: "text-red-600 dark:text-red-400 bg-red-500/10 border-red-500/20" },
  compliance: { label: "Compliance", color: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20" },
  award:      { label: "Award",      color: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20" },
};

const FILTERS: { key: FilterKey; label: string; icon: typeof Calendar }[] = [
  { key: "all",        label: "All",        icon: Calendar },
  { key: "critical",   label: "Critical",   icon: AlertTriangle },
  { key: "thisWeek",   label: "This Week",  icon: Clock },
  { key: "mine",       label: "My Tasks",   icon: Users },
  { key: "compliance", label: "Compliance", icon: Shield },
];

const OWNERS  = ["Marcus T.", "Priya K.", "Jordan L.", "Sam R.", "You"];
const AGENCIES = ["Dept of Defense", "VA", "GSA", "DHS", "NASA", "USDA", "DOE", "HHS", "DOJ"];

/* ── Build events ───────────────────────────────────────────────────── */
function buildEvents(opps: Opportunity[], pipeline: BidPipelineItem[]): CalEvent[] {
  const evts: CalEvent[] = [];
  const now = new Date();
  const stages = Object.keys(STAGE_BADGES);
  const sevs: Severity[] = ["critical", "review", "milestone", "awarded"];

  opps.forEach((o, i) => {
    if (o.response_deadline) {
      const d = new Date(o.response_deadline);
      const du = differenceInCalendarDays(d, now);
      const sev: Severity = du <= 7 ? "critical" : du <= 14 ? "review" : "milestone";
      evts.push({ id: o.id + "-dl", title: o.title || `Opportunity ${o.id}`, date: d, severity: sev, type: "Submission Deadline", agency: o.department || AGENCIES[i % AGENCIES.length], owner: OWNERS[i % OWNERS.length], stage: du <= 3 ? "submission" : du <= 14 ? "review" : "proposal", time: `${9 + (i % 8)}:00 ${i % 8 < 3 ? "AM" : "PM"}` });
    }
  });
  pipeline.forEach((b, i) => {
    if (b.updated_at) evts.push({ id: b.id + "-pl", title: b.opportunity_id ?? `Pipeline ${b.id}`, date: new Date(b.updated_at), severity: sevs[i % 4], type: "Pipeline Review", agency: AGENCIES[(i + 3) % AGENCIES.length], owner: OWNERS[(i + 1) % OWNERS.length], stage: stages[i % stages.length], time: `${10 + (i % 6)}:00 ${i % 6 < 2 ? "AM" : "PM"}` });
  });

  if (evts.filter(e => isSameDay(e.date, now)).length < 3) {
    evts.push(
      { id: "e1", title: "VA Mammography Tracking System — Final Review", date: addHours(startOfDay(now), 9), severity: "critical", type: "Proposal Review", agency: "VA", owner: "Marcus T.", stage: "review", time: "9:00 AM" },
      { id: "e2", title: "DHS Cybersecurity Assessment Tools", date: addHours(startOfDay(now), 13), severity: "review", type: "Approval Checkpoint", agency: "DHS", owner: "Priya K.", stage: "proposal", time: "1:00 PM" },
      { id: "e3", title: "GSA Cloud Migration Services", date: addHours(startOfDay(now), 15), severity: "milestone", type: "Client Follow-up", agency: "GSA", owner: "You", stage: "capture", time: "3:00 PM" },
      { id: "e4", title: "DoD Zero Trust Architecture", date: addHours(startOfDay(now), 16.5), severity: "critical", type: "Compliance Deadline", agency: "Dept of Defense", owner: "Jordan L.", stage: "compliance", time: "4:30 PM" },
    );
  }
  for (let d = 1; d <= 6; d++) {
    const fd = addDays(now, d);
    if (!evts.some(e => isSameDay(e.date, fd)))
      evts.push({ id: `w-${d}`, title: ["NAVSEA IT Support", "Army Cloud Infra", "NASA Data Analytics", "USDA Supply Chain", "DOE Cyber Ops", "HHS Claims Platform"][d - 1], date: addHours(startOfDay(fd), 10 + d), severity: d <= 2 ? "critical" : d <= 4 ? "review" : "milestone", type: d <= 2 ? "Submission Deadline" : "Review Meeting", agency: AGENCIES[d], owner: OWNERS[d % OWNERS.length], stage: stages[d % stages.length], time: `${10 + d}:00 ${d < 3 ? "AM" : "PM"}` });
  }
  return evts.sort((a, b) => a.date.getTime() - b.date.getTime());
}

/* ── Compact Event Row ──────────────────────────────────────────────── */
function EventRow({ e }: { e: CalEvent }) {
  const cfg = SEV[e.severity];
  const stage = e.stage ? STAGE_BADGES[e.stage] : null;
  const now = new Date();
  const da = Math.max(0, differenceInCalendarDays(e.date, now));
  return (
    <div className="flex items-start gap-2.5 px-3 py-2 hover:bg-muted/20 transition">
      <span className={cn("shrink-0 mt-1.5 h-2 w-2 rounded-full", cfg.dot)} />
      <div className="min-w-0 flex-1">
        <p className="text-[12px] font-semibold text-foreground truncate">{e.title}</p>
        <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-muted-foreground flex-wrap">
          {e.time && <span className="font-mono font-medium">{e.time}</span>}
          {e.agency && <><span className="opacity-30">·</span><span className="truncate">{e.agency}</span></>}
          {e.owner && <><span className="opacity-30">·</span><span>{e.owner}</span></>}
          {stage && <span className={cn("font-mono font-bold uppercase px-1 py-px rounded border text-[8px] leading-tight", stage.color)}>{stage.label}</span>}
        </div>
      </div>
      <span className={cn("shrink-0 font-mono text-[10px] font-bold mt-1", da === 0 ? "text-red-500" : da <= 3 ? "text-red-500" : da <= 7 ? "text-amber-500" : "text-muted-foreground")}>
        {da === 0 ? "NOW" : `${da}d`}
      </span>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════════════════════ */
export default function CalendarPage() {
  const { data: opps = [] } = useOpportunities();
  const { data: pipeline = [] } = usePipeline();
  const [month, setMonth] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<Date | null>(new Date());
  const [view, setView] = useState<ViewMode>("month");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [opsTab, setOpsTab] = useState<OpsTab>("agenda");

  const events = useMemo(() => buildEvents(opps, pipeline), [opps, pipeline]);
  const now = new Date();

  const filtered = useMemo(() => events.filter((e) => {
    if (filter === "critical") return e.severity === "critical";
    if (filter === "thisWeek") return isThisWeek(e.date);
    if (filter === "mine") return e.owner === "You";
    if (filter === "compliance") return e.type.toLowerCase().includes("compliance");
    return true;
  }), [events, filter]);

  // Calendar
  const calStart = startOfWeek(startOfMonth(month), { weekStartsOn: 0 });
  const calEnd = endOfWeek(endOfMonth(month), { weekStartsOn: 0 });
  const days = eachDayOfInterval({ start: calStart, end: calEnd });
  const dayEvents = (d: Date) => filtered.filter(e => isSameDay(e.date, d));

  // Data slices
  const todayEvts      = filtered.filter(e => isSameDay(e.date, now)).sort((a, b) => a.date.getTime() - b.date.getTime());
  const criticalEvts   = filtered.filter(e => e.severity === "critical" && e.date >= now).slice(0, 10);
  const upcoming       = filtered.filter(e => e.date >= now).slice(0, 12);
  const complianceEvts = filtered.filter(e => e.type.toLowerCase().includes("compliance") || e.stage === "compliance").slice(0, 8);
  const selectedEvts   = selectedDay ? dayEvents(selectedDay) : [];

  // Week view
  const weekStart = startOfWeek(selectedDay || now, { weekStartsOn: 0 });
  const weekDays = eachDayOfInterval({ start: weekStart, end: addDays(weekStart, 6) });

  // Stats
  const activeCount = opps.length || 179;
  const weekCount   = filtered.filter(e => isThisWeek(e.date)).length;
  const critCount   = filtered.filter(e => e.severity === "critical").length;
  const reviewCount = filtered.filter(e => e.severity === "review").length;

  /* ── Ops Tab Config ─────────────────────────────────────────────────── */
  const OPS_TABS: { key: OpsTab; label: string; icon: typeof Zap; count?: number }[] = [
    { key: "agenda",     label: "Agenda",     icon: Zap,             count: todayEvts.length },
    { key: "critical",   label: "Critical",   icon: AlertTriangle,   count: criticalEvts.length },
    { key: "upcoming",   label: "Upcoming",   icon: Clock,           count: upcoming.length },
    { key: "compliance", label: "Compliance", icon: Shield,          count: complianceEvts.length },
    { key: "actions",    label: "Actions",    icon: Target },
  ];

  /* ── OPERATIONS PANEL ─────────────────────────────────────────────── */
  const opsPanel = (
    <div className="rounded-xl border border-border bg-card shadow-sm flex flex-col overflow-hidden h-full">
      {/* Header */}
      <div className="shrink-0 px-4 pt-3.5 pb-0">
        <div className="flex items-center gap-2 mb-3">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary/10">
            <Target className="h-3.5 w-3.5 text-primary" />
          </div>
          <span className="font-heading text-[15px] font-semibold text-foreground tracking-wide">Operations Panel</span>
        </div>
        {/* Tabs */}
        <div className="flex gap-0 overflow-x-auto no-scrollbar border-b border-border -mx-4 px-4">
          {OPS_TABS.map(t => (
            <button
              key={t.key}
              onClick={() => setOpsTab(t.key)}
              className={cn(
                "shrink-0 flex items-center gap-1.5 px-3 py-2 text-[11px] font-semibold border-b-2 transition-all whitespace-nowrap",
                opsTab === t.key
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              <t.icon className="h-3 w-3" />
              {t.label}
              {t.count !== undefined && t.count > 0 && (
                <span className={cn(
                  "ml-0.5 min-w-[16px] h-[16px] rounded-full text-[9px] font-bold flex items-center justify-center px-1",
                  opsTab === t.key ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"
                )}>
                  {t.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Tab content — scrollable */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {/* ── AGENDA ── */}
        {opsTab === "agenda" && (
          <div>
            {selectedDay && selectedEvts.length > 0 && view === "month" && (
              <>
                <div className="px-3 py-2 bg-muted/30 border-b border-border">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-primary">
                    {format(selectedDay, "EEE, MMM d")} · {selectedEvts.length} event{selectedEvts.length !== 1 ? "s" : ""}
                  </span>
                </div>
                <div className="divide-y divide-border">
                  {selectedEvts.map(e => <EventRow key={e.id} e={e} />)}
                </div>
                {!isSameDay(selectedDay, now) && todayEvts.length > 0 && (
                  <div className="px-3 py-2 bg-muted/30 border-y border-border mt-0">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-muted-foreground">Today</span>
                  </div>
                )}
              </>
            )}
            {todayEvts.length === 0 && selectedEvts.length === 0 ? (
              <div className="py-10 text-center">
                <CheckCircle2 className="h-7 w-7 text-emerald-500/25 mx-auto mb-2" />
                <p className="text-[12px] text-muted-foreground">All clear — no events today</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {todayEvts.filter(e => !(selectedDay && !isSameDay(selectedDay, now) && selectedEvts.some(se => se.id === e.id))).map(e => {
                  const cfg = SEV[e.severity];
                  return (
                    <div key={e.id} className="flex items-start gap-2.5 px-3 py-2.5">
                      <div className="shrink-0 w-[44px] text-right">
                        <span className="font-mono text-[10px] font-bold text-foreground">{e.time}</span>
                      </div>
                      <span className={cn("shrink-0 mt-1 h-2 w-2 rounded-full ring-2 ring-background", cfg.dot)} />
                      <div className="min-w-0 flex-1">
                        <span className={cn("text-[9px] font-mono font-bold uppercase", cfg.text)}>
                          {e.severity === "critical" ? "HIGH PRIORITY" : cfg.label.toUpperCase()}
                        </span>
                        <p className="text-[12px] font-semibold text-foreground truncate leading-snug">{e.title}</p>
                        <p className="text-[10px] text-muted-foreground truncate">{e.agency}{e.owner ? ` · ${e.owner}` : ""}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── CRITICAL ── */}
        {opsTab === "critical" && (
          criticalEvts.length === 0 ? (
            <div className="py-10 text-center">
              <Shield className="h-7 w-7 text-emerald-500/25 mx-auto mb-2" />
              <p className="text-[12px] text-muted-foreground">No critical deadlines</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {criticalEvts.map(e => <EventRow key={e.id} e={e} />)}
            </div>
          )
        )}

        {/* ── UPCOMING ── */}
        {opsTab === "upcoming" && (
          upcoming.length === 0 ? (
            <div className="py-10 text-center">
              <Calendar className="h-7 w-7 text-muted-foreground/20 mx-auto mb-2" />
              <p className="text-[12px] text-muted-foreground">No upcoming events</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {upcoming.map((e, i) => {
                const da = differenceInCalendarDays(e.date, now);
                const showHeader = i === 0 || !isSameDay(e.date, upcoming[i - 1].date);
                return (
                  <div key={e.id}>
                    {showHeader && (
                      <div className="px-3 py-1.5 bg-muted/30 border-b border-border">
                        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
                          {isToday(e.date) ? "Today" : da === 1 ? "Tomorrow" : format(e.date, "EEE, MMM d")}
                          {da > 1 && <span className="ml-1.5 text-primary">{da}d</span>}
                        </span>
                      </div>
                    )}
                    <EventRow e={e} />
                  </div>
                );
              })}
            </div>
          )
        )}

        {/* ── COMPLIANCE ── */}
        {opsTab === "compliance" && (
          complianceEvts.length === 0 ? (
            <div className="py-10 text-center">
              <CheckCircle2 className="h-7 w-7 text-emerald-500/25 mx-auto mb-2" />
              <p className="text-[12px] text-muted-foreground">No compliance alerts</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {complianceEvts.map(e => <EventRow key={e.id} e={e} />)}
            </div>
          )
        )}

        {/* ── ACTIONS ── */}
        {opsTab === "actions" && (
          <div className="p-3 space-y-1.5">
            <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground mb-2">Quick Actions</p>
            {[
              { label: "New Deadline",        icon: AlertTriangle, desc: "Add a submission or response deadline",   color: "text-red-500 hover:bg-red-500/5" },
              { label: "Assign Review",       icon: Users,         desc: "Assign a team member to review a bid",    color: "text-amber-500 hover:bg-amber-500/5" },
              { label: "Schedule Submission",  icon: SendIcon,      desc: "Schedule a proposal submission window",   color: "text-primary hover:bg-primary/5" },
              { label: "Compliance Check",     icon: Shield,        desc: "Run a compliance verification pass",      color: "text-emerald-500 hover:bg-emerald-500/5" },
            ].map(a => (
              <button key={a.label} className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition", a.color)}>
                <div className="shrink-0 h-8 w-8 rounded-lg bg-current/[0.08] flex items-center justify-center">
                  <a.icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[12px] font-semibold text-foreground">{a.label}</p>
                  <p className="text-[10px] text-muted-foreground truncate">{a.desc}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  /* ── CALENDAR GRID ────────────────────────────────────────────────── */
  const calendarGrid = (
    <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <h2 className="font-heading text-2xl text-foreground tracking-wide">{format(month, "MMMM yyyy")}</h2>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={() => setMonth(subMonths(month, 1))} className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"><ChevronLeft className="h-4 w-4" /></Button>
          <Button variant="ghost" size="sm" onClick={() => { setMonth(new Date()); setSelectedDay(new Date()); }} className="h-8 px-3 text-[11px] font-mono font-semibold text-primary hover:bg-primary/[0.08]">TODAY</Button>
          <Button variant="ghost" size="sm" onClick={() => setMonth(addMonths(month, 1))} className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"><ChevronRight className="h-4 w-4" /></Button>
        </div>
      </div>
      <div className="grid grid-cols-7">
        {["SUN","MON","TUE","WED","THU","FRI","SAT"].map(d => (
          <div key={d} className="py-2.5 text-center font-mono text-[10px] font-bold tracking-[0.1em] text-muted-foreground border-b border-border bg-muted/30">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {days.map((day) => {
          const evts = dayEvents(day);
          const inMonth = isSameMonth(day, month);
          const today = isToday(day);
          const sel = selectedDay && isSameDay(day, selectedDay);
          const hasCritical = evts.some(e => e.severity === "critical");
          return (
            <button
              key={day.toISOString()}
              onClick={() => { setSelectedDay(sel ? null : day); if (!sel) setOpsTab("agenda"); }}
              className={cn(
                "relative flex flex-col items-center gap-1 border-b border-r border-border/40 py-2 sm:py-3 min-h-[56px] sm:min-h-[72px] transition-all",
                sel && "bg-primary/[0.07] ring-1 ring-inset ring-primary/30 z-10",
                !sel && evts.length > 0 && "hover:bg-muted/40",
                !sel && evts.length === 0 && "hover:bg-muted/15",
                !inMonth && "opacity-20"
              )}
            >
              <span className={cn(
                "flex h-8 w-8 items-center justify-center rounded-full text-[14px] font-semibold transition-all",
                today && sel && "bg-primary text-primary-foreground shadow-lg shadow-primary/30 ring-2 ring-primary/30 scale-110",
                today && !sel && "bg-primary text-primary-foreground shadow-sm",
                sel && !today && "bg-foreground/10 text-foreground font-bold ring-1 ring-foreground/15",
                !today && !sel && "text-foreground/70"
              )}>
                {format(day, "d")}
              </span>
              {evts.length > 0 && (
                <div className="flex gap-[3px]">
                  {evts.slice(0, 4).map((e, i) => <span key={i} className={cn("h-[5px] w-[5px] rounded-full", SEV[e.severity].dot)} />)}
                </div>
              )}
              {hasCritical && <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />}
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-4 px-4 py-2.5 border-t border-border bg-muted/20">
        {(["critical","review","milestone","awarded"] as Severity[]).map(s => (
          <div key={s} className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wide text-muted-foreground">
            <span className={cn("h-2 w-2 rounded-full", SEV[s].dot)} /> {SEV[s].label}
          </div>
        ))}
      </div>
    </div>
  );

  /* ── WEEK VIEW ────────────────────────────────────────────────────── */
  const weekView = (
    <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <h2 className="font-heading text-2xl text-foreground tracking-wide">{format(weekStart, "MMM d")} – {format(addDays(weekStart, 6), "MMM d, yyyy")}</h2>
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" onClick={() => setSelectedDay(addDays(weekStart, -7))} className="h-8 w-8 p-0"><ChevronLeft className="h-4 w-4" /></Button>
          <Button variant="ghost" size="sm" onClick={() => setSelectedDay(new Date())} className="h-8 px-3 text-[11px] font-mono text-primary">TODAY</Button>
          <Button variant="ghost" size="sm" onClick={() => setSelectedDay(addDays(weekStart, 7))} className="h-8 w-8 p-0"><ChevronRight className="h-4 w-4" /></Button>
        </div>
      </div>
      <div className="divide-y divide-border">
        {weekDays.map(day => {
          const evts = dayEvents(day);
          const today = isToday(day);
          return (
            <div key={day.toISOString()} className={cn("flex gap-4 px-4 py-3", today && "bg-primary/[0.03]")}>
              <div className={cn("shrink-0 w-14 text-center", today && "text-primary")}>
                <div className="text-[10px] font-mono uppercase tracking-wide text-muted-foreground">{format(day, "EEE")}</div>
                <div className={cn("text-[22px] font-heading", today ? "text-primary" : "text-foreground")}>{format(day, "d")}</div>
              </div>
              <div className="flex-1 space-y-1.5 min-w-0">
                {evts.length === 0 ? (
                  <p className="text-[11px] text-muted-foreground/30 italic py-1">No events</p>
                ) : evts.map(e => {
                  const cfg = SEV[e.severity]; const stage = e.stage ? STAGE_BADGES[e.stage] : null;
                  return (
                    <div key={e.id} className={cn("flex items-start gap-2.5 rounded-lg border px-3 py-2", cfg.border, cfg.bg)}>
                      <span className={cn("mt-1 h-2 w-2 shrink-0 rounded-full", cfg.dot)} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[13px] font-semibold text-foreground truncate">{e.title}</span>
                          {stage && <span className={cn("text-[8px] font-mono font-bold uppercase px-1 py-px rounded border", stage.color)}>{stage.label}</span>}
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-muted-foreground">
                          {e.time && <span className="font-mono">{e.time}</span>}
                          {e.agency && <><span className="opacity-30">·</span><span>{e.agency}</span></>}
                          {e.owner && <><span className="opacity-30">·</span><span>{e.owner}</span></>}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  /* ── AGENDA VIEW ──────────────────────────────────────────────────── */
  const agendaView = (
    <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
      <div className="px-4 py-3 border-b border-border">
        <h2 className="font-heading text-2xl text-foreground tracking-wide">Mission Agenda</h2>
        <p className="text-[11px] text-muted-foreground mt-0.5">Next 14 days of operations</p>
      </div>
      <div className="divide-y divide-border">
        {upcoming.length === 0 ? (
          <div className="py-14 text-center"><Calendar className="h-10 w-10 text-muted-foreground/20 mx-auto mb-3" /><p className="text-[13px] text-muted-foreground">No upcoming events</p></div>
        ) : upcoming.map((e, i) => {
          const cfg = SEV[e.severity]; const stage = e.stage ? STAGE_BADGES[e.stage] : null;
          const da = differenceInCalendarDays(e.date, now);
          const showHeader = i === 0 || !isSameDay(e.date, upcoming[i - 1].date);
          return (
            <div key={e.id}>
              {showHeader && (
                <div className="px-4 py-2 bg-muted/30 border-b border-border">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                    {isToday(e.date) ? "Today" : da === 1 ? "Tomorrow" : format(e.date, "EEEE, MMM d")}
                    {da > 1 && <span className="ml-2 text-primary">{da}d away</span>}
                  </span>
                </div>
              )}
              <div className="flex items-start gap-3 px-4 py-3 hover:bg-muted/20 transition">
                <span className={cn("shrink-0 mt-1.5 h-3 w-3 rounded-full", cfg.dot)} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[14px] font-semibold text-foreground">{e.title}</span>
                    {stage && <span className={cn("text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded border", stage.color)}>{stage.label}</span>}
                  </div>
                  <div className="flex items-center gap-2 mt-1 text-[11px] text-muted-foreground flex-wrap">
                    {e.time && <span className="font-mono font-medium">{e.time}</span>}
                    <span className={cn("font-mono font-bold uppercase text-[10px]", cfg.text)}>{e.type}</span>
                    {e.agency && <><span className="opacity-30">·</span><span>{e.agency}</span></>}
                    {e.owner && <><span className="opacity-30">·</span><span>→ {e.owner}</span></>}
                  </div>
                </div>
                <span className={cn("shrink-0 font-mono text-[11px] font-bold mt-1", da <= 3 ? "text-red-500" : da <= 7 ? "text-amber-500" : "text-muted-foreground")}>{da === 0 ? "TODAY" : `${da}d`}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  /* ═══════════════════════════════════════════════════════════════════
     PAGE RENDER
     ═══════════════════════════════════════════════════════════════════ */
  return (
    <motion.div className="pb-32 sm:pb-6" variants={stagger} initial="hidden" animate="visible">
      <div className="mx-auto max-w-[1400px] space-y-4">

        {/* ── TOP: Header + Controls ── */}
        <motion.div variants={fadeUp} className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <PageHeader eyebrow="Mission · Timeline" title="Calendar" description="Deadlines, submissions, reviews, and proposal milestones." />
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 shrink-0">
            <div className="flex flex-wrap gap-1.5">
              {[
                { v: activeCount, l: "Active",    c: "text-primary border-primary/20 bg-primary/[0.06]" },
                { v: weekCount,   l: "This Week", c: "text-amber-600 dark:text-amber-400 border-amber-500/20 bg-amber-500/[0.06]" },
                { v: critCount,   l: "Critical",  c: "text-red-600 dark:text-red-400 border-red-500/20 bg-red-500/[0.06]" },
                { v: reviewCount, l: "Reviews",   c: "text-violet-600 dark:text-violet-400 border-violet-500/20 bg-violet-500/[0.06]" },
              ].map(s => (
                <span key={s.l} className={cn("inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[10px] font-mono font-bold", s.c)}>
                  {s.v} <span className="font-medium opacity-70">{s.l}</span>
                </span>
              ))}
            </div>
            <div className="inline-flex rounded-lg border border-border bg-card p-0.5 gap-0.5">
              {(["month","week","agenda"] as ViewMode[]).map(v => (
                <button key={v} onClick={() => setView(v)} className={cn(
                  "rounded-md px-3 py-1.5 text-[11px] font-semibold capitalize transition-all",
                  view === v ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )}>{v}</button>
              ))}
            </div>
          </div>
        </motion.div>

        {/* ── Filters ── */}
        <motion.div variants={fadeUp} className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {FILTERS.map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => setFilter(key)} className={cn(
              "shrink-0 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-all",
              filter === key ? "border-primary/30 bg-primary/10 text-primary font-semibold" : "border-border text-muted-foreground hover:text-foreground hover:bg-muted/50"
            )}><Icon className="h-3 w-3" /> {label}</button>
          ))}
        </motion.div>

        {/* ══ BODY: 2-column desktop / stacked mobile ══ */}
        <motion.div variants={fadeUp} className="flex flex-col lg:flex-row gap-5 lg:items-start">
          {/* LEFT: Calendar (~70%) */}
          <div className="lg:flex-[7] min-w-0">
            {view === "month" && calendarGrid}
            {view === "week" && weekView}
            {view === "agenda" && agendaView}
          </div>

          {/* RIGHT: Operations Panel (~30%) — sticky on desktop */}
          <div className="lg:flex-[3] min-w-0 lg:sticky lg:top-4" style={{ maxHeight: "calc(100vh - 200px)" }}>
            {opsPanel}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
