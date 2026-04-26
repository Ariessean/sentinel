import { Link } from "react-router-dom";
import { ArrowRight, Clock, TrendingUp } from "lucide-react";
import { useOpportunities, useMatchScores } from "@/hooks/useSupabaseData";
import type { Opportunity } from "@/lib/types";

function daysUntil(deadline: string): number {
  const ms = new Date(deadline).getTime() - Date.now();
  return Math.ceil(ms / 86_400_000);
}

function fmtValue(v: number): string {
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(0)}K`;
  return `$${v}`;
}

function urgencyColor(days: number): string {
  if (days <= 7) return "text-red-400";
  if (days <= 21) return "text-amber-400";
  return "text-[#475569]";
}

function scoreColor(score: number): string {
  if (score >= 80) return "bg-emerald-500/15 text-emerald-400 ring-emerald-500/20";
  if (score >= 60) return "bg-sky-500/15 text-sky-400 ring-sky-500/20";
  return "bg-foreground/[0.05] text-[#64748B] ring-foreground/10";
}

interface BidRowProps {
  opp: Opportunity;
  score?: number;
}

function BidRow({ opp, score }: BidRowProps) {
  const days = opp.response_deadline ? daysUntil(opp.response_deadline) : null;
  const expired = days !== null && days < 0;

  return (
    <Link
      to="/scanner"
      className="group flex items-start gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-foreground/[0.04] cursor-pointer overflow-hidden w-full"
    >
      {/* Score badge */}
      <span
        className={`mt-0.5 shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold ring-1 ${score !== undefined ? scoreColor(score) : "bg-foreground/[0.05] text-[#475569] ring-foreground/10"}`}
      >
        {score !== undefined ? score : "–"}
      </span>

      {/* Main content */}
      <div className="min-w-0 flex-1 overflow-hidden">
        <p className="text-[12px] font-medium text-foreground/80 group-hover:text-foreground transition-colors leading-snug break-words">
          {opp.title}
        </p>
        <p className="mt-0.5 text-[11px] text-[#475569] truncate">
          {opp.department ?? "Unknown Agency"}
          {opp.type_of_set_aside ? ` · ${opp.type_of_set_aside}` : ""}
        </p>
      </div>

      {/* Right meta */}
      <div className="shrink-0 text-right ml-1">
        {opp.estimated_value > 0 ? (
          <p className="text-[11px] font-mono text-muted-foreground">{fmtValue(opp.estimated_value)}</p>
        ) : null}
        {days !== null ? (
          <p className={`flex items-center justify-end gap-0.5 text-[10px] mt-0.5 ${expired ? "text-red-500" : urgencyColor(days)}`}>
            <Clock className="h-2.5 w-2.5" />
            {expired ? "Expired" : days === 0 ? "Due today" : `${days}d`}
          </p>
        ) : null}
      </div>
    </Link>
  );
}

export function NewBidFeed() {
  const { data: opps = [], isLoading } = useOpportunities();
  const { data: scores = [] } = useMatchScores();

  const sorted = [...opps]
    .filter((o) => {
      const days = o.response_deadline ? daysUntil(o.response_deadline) : 1;
      return days >= 0;
    })
    .sort((a, b) => {
      const sa = scores.find((s) => s.opportunity_id === a.id)?.score ?? 0;
      const sb = scores.find((s) => s.opportunity_id === b.id)?.score ?? 0;
      return sb - sa;
    });

  const newCount = sorted.filter((o) => {
    if (!o.posted_date) return false;
    return Date.now() - new Date(o.posted_date).getTime() < 7 * 86_400_000;
  }).length;

  return (
    <div className="glass rounded-xl flex flex-col overflow-hidden h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-5 pb-3 shrink-0">
        <div>
          <h3 className="font-display text-sm font-semibold text-foreground flex items-center gap-2">
            New Bid Feed
            {newCount > 0 ? (
              <span className="rounded-full bg-sky-500/15 px-1.5 py-0.5 font-mono text-[9px] text-sky-400 ring-1 ring-sky-500/20">
                {newCount} new
              </span>
            ) : null}
          </h3>
          <p className="text-[11px] text-[#475569] mt-0.5">Ranked by AI score · Active solicitations</p>
        </div>
        <Link
          to="/scanner"
          className="flex items-center gap-1 text-[11px] text-primary hover:text-primary/80 transition-colors"
        >
          View all <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      {/* Divider */}
      <div className="h-px bg-foreground/[0.05] mx-5 shrink-0" />

      {/* Feed */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-2 py-2 min-h-0">
        {isLoading ? (
          <div className="space-y-1 px-1 pt-1">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 px-3 py-2.5 rounded-lg">
                <div className="h-5 w-7 rounded-md bg-foreground/[0.05] animate-pulse shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3 w-3/4 rounded bg-foreground/[0.05] animate-pulse" />
                  <div className="h-2.5 w-1/2 rounded bg-foreground/[0.04] animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : sorted.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 text-center px-4">
            <TrendingUp className="h-8 w-8 text-[#1D283A] mb-2" />
            <p className="text-[12px] text-[#475569]">No active bids yet</p>
            <p className="text-[11px] text-[#334155] mt-0.5">Run a SAM.gov scan to populate the feed</p>
          </div>
        ) : (
          <div className="space-y-0.5">
            {sorted.slice(0, 8).map((opp) => {
              const score = scores.find((s) => s.opportunity_id === opp.id)?.score;
              return <BidRow key={opp.id} opp={opp} score={score} />;
            })}
          </div>
        )}
      </div>
    </div>
  );
}
