import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { VendorCard, type VendorMatch } from "./VendorCard";
import { OutreachEmailModal } from "./OutreachEmailModal";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  Search,
  RefreshCw,
  Users,
  TrophyIcon,
  BarChart2,
} from "lucide-react";

// ── Types ──────────────────────────────────────────────────────────────────

export interface VendorIntelligenceTabProps {
  opportunityId: string;
  naicsCode: string | null;
  state: string | null;
  setAsideType: string | null;
  opportunityTitle: string;
}

type SortMode = "score" | "awards";

const KNOWN_CERTS = [
  "SDVOSB",
  "VOSB",
  "WOSB",
  "HUBZone",
  "8(a)",
  "Small Business",
];

// ── Loading skeleton ───────────────────────────────────────────────────────

function VendorCardSkeleton() {
  return (
    <div className="bg-card border border-border rounded-xl p-4 space-y-3">
      <div className="flex justify-between items-start">
        <div className="space-y-1.5 flex-1 pr-12">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
        <Skeleton className="h-10 w-10 rounded-lg shrink-0" />
      </div>
      <Skeleton className="h-3 w-1/3" />
      <div className="flex gap-1.5">
        <Skeleton className="h-5 w-16 rounded" />
        <Skeleton className="h-5 w-14 rounded" />
        <Skeleton className="h-5 w-12 rounded" />
      </div>
      <Skeleton className="h-3 w-2/3" />
      <div className="flex gap-2 pt-1">
        <Skeleton className="h-8 flex-1 rounded-md" />
        <Skeleton className="h-8 flex-1 rounded-md" />
      </div>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────

export function VendorIntelligenceTab({
  opportunityId,
  naicsCode,
  state,
  setAsideType,
  opportunityTitle,
}: VendorIntelligenceTabProps) {
  const queryClient = useQueryClient();
  const [sortMode, setSortMode] = useState<SortMode>("score");
  const [activeCertFilter, setActiveCertFilter] = useState<string | null>(null);

  // Outreach modal state
  const [outreachVendorId, setOutreachVendorId] = useState<string | null>(null);

  // ── Fetch vendor matches ──
  const {
    data: matches,
    isLoading,
    isFetching,
    refetch,
  } = useQuery<VendorMatch[]>({
    queryKey: ["vendors", opportunityId],
    queryFn: () =>
      api.get<VendorMatch[]>(
        `/api/opportunities/${opportunityId}/vendors`
      ),
    staleTime: 30_000,
  });

  // ── Search / scan mutation ──
  const searchMutation = useMutation({
    mutationFn: () =>
      api.post<{ count: number }>("/api/vendors/search", {
        opportunityId,
        naicsCode,
        state,
        setAsideType,
      }),
    onSuccess: (res) => {
      toast.success(
        `Found ${res?.count ?? 0} vendor matches`
      );
      queryClient.invalidateQueries({ queryKey: ["vendors", opportunityId] });
    },
    onError: (err: Error) => {
      toast.error(err.message ?? "Vendor search failed");
    },
  });

  // ── Teaming toggle mutation ──
  const teamingMutation = useMutation({
    mutationFn: ({
      vendorId,
    }: {
      matchId: string;
      vendorId: string;
      inTeamingList: boolean;
    }) => {
      // Backend toggles teaming status on each POST
      return api.post<{ inTeamingList: boolean }>(
        `/api/vendors/opportunity/${opportunityId}/team/${vendorId}`
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vendors", opportunityId] });
    },
    onError: (err: Error) => {
      toast.error(err.message ?? "Failed to update teaming list");
    },
  });

  const handleToggleTeaming = (matchId: string, vendorId: string) => {
    const match = matches?.find((m) => m.matchId === matchId);
    if (!match) return;
    teamingMutation.mutate({
      matchId,
      vendorId,
      inTeamingList: match.inTeamingList,
    });
  };

  const handleGenerateOutreach = (vendorId: string) => {
    setOutreachVendorId(vendorId);
  };

  // ── Derive display data ──

  const hasMatches = matches && matches.length > 0;

  // Collect all cert filters present across all vendors
  const availableCerts = hasMatches
    ? KNOWN_CERTS.filter((cert) =>
        matches.some((m) => m.vendor.certifications.includes(cert))
      )
    : [];

  // Filter by cert
  const filtered = hasMatches
    ? activeCertFilter
      ? matches.filter((m) =>
          m.vendor.certifications.includes(activeCertFilter)
        )
      : matches
    : [];

  // Sort
  const sorted = [...filtered].sort((a, b) => {
    if (sortMode === "score") return b.score - a.score;
    const aAwards = a.vendor.totalAwardedAmount ?? 0;
    const bAwards = b.vendor.totalAwardedAmount ?? 0;
    return bAwards - aAwards;
  });

  const teamingCount = matches
    ? matches.filter((m) => m.inTeamingList).length
    : 0;

  const isSearching = searchMutation.isPending;

  // ── Loading state ──
  if (isLoading) {
    return (
      <div className="space-y-3 p-1">
        <VendorCardSkeleton />
        <VendorCardSkeleton />
        <VendorCardSkeleton />
      </div>
    );
  }

  // ── Empty state ──
  if (!hasMatches) {
    return (
      <div className="flex flex-col items-center justify-center py-14 px-6 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 ring-1 ring-emerald-500/20 mb-4">
          <Users className="h-6 w-6 text-emerald-500" />
        </div>
        <h3 className="text-base font-semibold mb-1.5">No vendor matches yet</h3>
        <p className="text-sm text-muted-foreground max-w-xs leading-relaxed mb-6">
          Run the vendor intelligence search to find qualified teaming partners.
        </p>
        <Button
          onClick={() => searchMutation.mutate()}
          disabled={isSearching}
          className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white h-10 px-6"
        >
          {isSearching ? (
            <>
              <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Searching SAM.gov…
            </>
          ) : (
            <>
              <Search className="h-4 w-4" />
              Find Vendors
            </>
          )}
        </Button>
      </div>
    );
  }

  // ── Matches view ──
  return (
    <div className="space-y-4">
      {/* ── Header row ── */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-semibold">
            {matches.length} Vendor{matches.length !== 1 ? "s" : ""} Found
          </span>
          {teamingCount > 0 && (
            <Badge
              variant="outline"
              className="text-xs gap-1 border-emerald-500/40 text-emerald-600 dark:text-emerald-400"
            >
              <Users className="h-3 w-3" />
              {teamingCount} in teaming list
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs gap-1.5"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", isFetching && "animate-spin")}
            />
            Refresh
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs gap-1.5 bg-emerald-600/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-600/20"
            onClick={() => searchMutation.mutate()}
            disabled={isSearching}
          >
            {isSearching ? (
              <>
                <div className="h-3 w-3 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                Searching…
              </>
            ) : (
              <>
                <Search className="h-3.5 w-3.5" />
                Find Vendors
              </>
            )}
          </Button>
        </div>
      </div>

      {/* ── Sort controls ── */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="text-xs text-muted-foreground mr-0.5">Sort:</span>
        <button
          onClick={() => setSortMode("score")}
          className={cn(
            "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition-colors border",
            sortMode === "score"
              ? "bg-foreground text-background border-foreground"
              : "bg-transparent border-border text-muted-foreground hover:text-foreground hover:border-foreground/40"
          )}
        >
          <BarChart2 className="h-3 w-3" />
          By Score
        </button>
        <button
          onClick={() => setSortMode("awards")}
          className={cn(
            "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition-colors border",
            sortMode === "awards"
              ? "bg-foreground text-background border-foreground"
              : "bg-transparent border-border text-muted-foreground hover:text-foreground hover:border-foreground/40"
          )}
        >
          <TrophyIcon className="h-3 w-3" />
          By Awards
        </button>
      </div>

      {/* ── Cert filter pills ── */}
      {availableCerts.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs text-muted-foreground mr-0.5">Filter:</span>
          <button
            onClick={() => setActiveCertFilter(null)}
            className={cn(
              "px-2.5 py-1 rounded-full text-xs font-medium transition-colors border",
              activeCertFilter === null
                ? "bg-foreground text-background border-foreground"
                : "bg-transparent border-border text-muted-foreground hover:text-foreground hover:border-foreground/40"
            )}
          >
            All
          </button>
          {availableCerts.map((cert) => (
            <button
              key={cert}
              onClick={() =>
                setActiveCertFilter(activeCertFilter === cert ? null : cert)
              }
              className={cn(
                "px-2.5 py-1 rounded-full text-xs font-medium transition-colors border",
                activeCertFilter === cert
                  ? "bg-foreground text-background border-foreground"
                  : "bg-transparent border-border text-muted-foreground hover:text-foreground hover:border-foreground/40"
              )}
            >
              {cert}
            </button>
          ))}
        </div>
      )}

      {/* ── Searching overlay indicator ── */}
      {isSearching && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground px-1">
          <div className="h-4 w-4 border-2 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin shrink-0" />
          Searching SAM.gov for new vendor matches…
        </div>
      )}

      {/* ── Vendor grid ── */}
      {sorted.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {sorted.map((match) => (
            <VendorCard
              key={match.matchId}
              match={match}
              opportunityId={opportunityId}
              onToggleTeaming={handleToggleTeaming}
              onGenerateOutreach={handleGenerateOutreach}
            />
          ))}
        </div>
      ) : (
        <div className="py-10 text-center text-sm text-muted-foreground">
          No vendors match the selected filter.
        </div>
      )}

      {/* ── Outreach modal ── */}
      <OutreachEmailModal
        open={outreachVendorId !== null}
        onClose={() => setOutreachVendorId(null)}
        vendorId={outreachVendorId}
        opportunityId={opportunityId}
        opportunityTitle={opportunityTitle}
      />
    </div>
  );
}
