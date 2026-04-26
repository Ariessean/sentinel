import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import {
  Building2,
  Mail,
  Phone,
  MapPin,
  ChevronDown,
  ChevronUp,
  Users,
  DollarSign,
  Briefcase,
  UserPlus,
  UserMinus,
  Send,
} from "lucide-react";

// ── Types ──────────────────────────────────────────────────────────────────

export interface VendorMatch {
  matchId: string;
  score: number;
  scoreBreakdown: {
    activeSam: number;
    naicsMatch: number;
    setAsideMatch: number;
    geoMatch: number;
    priorAwards: number;
    recentActivity: number;
    total: number;
  } | null;
  inTeamingList: boolean;
  vendor: {
    id: string;
    uei: string;
    cageCode: string | null;
    legalBusinessName: string;
    dbaName: string | null;
    state: string | null;
    address: string | null;
    pocName: string | null;
    pocEmail: string | null;
    pocPhone: string | null;
    entityStatus: string | null;
    totalAwardedAmount: number | null;
    awardCount: number | null;
    lastAwardDate: string | null;
    naicsCodes: string[];
    certifications: string[];
    recentAwards: Array<{
      description: string | null;
      awardAmount: number;
      agencyName: string | null;
      awardDate: string | null;
    }>;
  };
}

interface VendorCardProps {
  match: VendorMatch;
  opportunityId: string;
  onToggleTeaming: (matchId: string, vendorId: string) => void;
  onGenerateOutreach: (vendorId: string) => void;
}

// ── Helpers ────────────────────────────────────────────────────────────────

function formatAwardAmount(val: number | null): string {
  if (val === null || val === 0) return "N/A";
  if (val >= 1_000_000_000) return `$${(val / 1_000_000_000).toFixed(1)}B`;
  if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) return `$${(val / 1_000).toFixed(0)}K`;
  return `$${val.toLocaleString()}`;
}

function truncate(str: string | null, maxLen: number): string {
  if (!str) return "";
  return str.length > maxLen ? str.slice(0, maxLen) + "…" : str;
}

// ── Certification badge config ─────────────────────────────────────────────

const CERT_CONFIG: Record<string, { label: string; className: string }> = {
  SDVOSB: {
    label: "SDVOSB",
    className:
      "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 border-blue-200 dark:border-blue-700",
  },
  VOSB: {
    label: "VOSB",
    className:
      "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300 border-indigo-200 dark:border-indigo-700",
  },
  WOSB: {
    label: "WOSB",
    className:
      "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300 border-purple-200 dark:border-purple-700",
  },
  HUBZone: {
    label: "HUBZone",
    className:
      "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300 border-orange-200 dark:border-orange-700",
  },
  "8(a)": {
    label: "8(a)",
    className:
      "bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300 border-teal-200 dark:border-teal-700",
  },
  "Small Business": {
    label: "SB",
    className:
      "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-600",
  },
};

const KNOWN_CERTS = ["SDVOSB", "VOSB", "WOSB", "HUBZone", "8(a)", "Small Business"];

function CertBadge({ cert }: { cert: string }) {
  const config = CERT_CONFIG[cert];
  if (!config) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold border",
        config.className
      )}
    >
      {config.label}
    </span>
  );
}

// ── Score dimension labels ─────────────────────────────────────────────────

const SCORE_DIMENSIONS: Array<{
  key: keyof NonNullable<VendorMatch["scoreBreakdown"]>;
  label: string;
  maxPoints: number;
}> = [
  { key: "activeSam", label: "Active SAM", maxPoints: 20 },
  { key: "naicsMatch", label: "NAICS Match", maxPoints: 25 },
  { key: "setAsideMatch", label: "Set-Aside Match", maxPoints: 20 },
  { key: "geoMatch", label: "Geo Match", maxPoints: 10 },
  { key: "priorAwards", label: "Prior Awards", maxPoints: 15 },
  { key: "recentActivity", label: "Recent Activity", maxPoints: 10 },
];

// ── Score color helpers ────────────────────────────────────────────────────

function scoreColor(score: number): string {
  if (score >= 70) return "text-emerald-600 dark:text-emerald-400";
  if (score >= 40) return "text-amber-600 dark:text-amber-400";
  return "text-red-600 dark:text-red-400";
}

function scoreBgBorder(score: number): string {
  if (score >= 70)
    return "bg-emerald-100 dark:bg-emerald-900/40 border-emerald-300 dark:border-emerald-700";
  if (score >= 40)
    return "bg-amber-100 dark:bg-amber-900/40 border-amber-300 dark:border-amber-700";
  return "bg-red-100 dark:bg-red-900/40 border-red-300 dark:border-red-700";
}

function dimensionProgressColor(pct: number): string {
  if (pct >= 70) return "bg-emerald-500";
  if (pct >= 40) return "bg-amber-500";
  return "bg-red-500";
}

// ── Main component ─────────────────────────────────────────────────────────

export function VendorCard({
  match,
  onToggleTeaming,
  onGenerateOutreach,
}: VendorCardProps) {
  const [showBreakdown, setShowBreakdown] = useState(false);
  const { vendor, score, scoreBreakdown, inTeamingList, matchId } = match;

  const activeCerts = vendor.certifications.filter((c) =>
    KNOWN_CERTS.includes(c)
  );

  const samActive =
    vendor.entityStatus?.toLowerCase().includes("active") ?? false;

  const recentAward = vendor.recentAwards[0] ?? null;

  const agencyNames = [
    ...new Set(
      vendor.recentAwards
        .map((a) => a.agencyName)
        .filter((n): n is string => !!n)
    ),
  ].slice(0, 2);

  return (
    <div className="bg-card border border-border rounded-xl p-4 flex flex-col gap-3 relative hover:border-border/80 transition-colors">
      {/* ── Score badge top-right ── */}
      <div
        className={cn(
          "absolute top-3 right-3 flex items-center justify-center w-10 h-10 rounded-lg border text-sm font-bold font-mono tabular-nums",
          scoreBgBorder(score),
          scoreColor(score)
        )}
      >
        {score}
      </div>

      {/* ── Company name + DBA ── */}
      <div className="pr-12">
        <h3 className="font-bold text-sm leading-snug line-clamp-2">
          {vendor.legalBusinessName}
        </h3>
        {vendor.dbaName && vendor.dbaName !== vendor.legalBusinessName && (
          <p className="text-xs text-muted-foreground mt-0.5">
            DBA: {vendor.dbaName}
          </p>
        )}
      </div>

      {/* ── UEI / CAGE ── */}
      <div className="flex items-center gap-3 flex-wrap">
        <span className="font-mono text-[11px] text-muted-foreground">
          UEI:{" "}
          <span className="text-foreground font-medium">{vendor.uei}</span>
        </span>
        {vendor.cageCode && (
          <span className="font-mono text-[11px] text-muted-foreground">
            CAGE:{" "}
            <span className="text-foreground font-medium">
              {vendor.cageCode}
            </span>
          </span>
        )}
      </div>

      {/* ── Location ── */}
      {(vendor.state || vendor.address) && (
        <div className="flex items-start gap-1.5 text-xs text-muted-foreground">
          <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <span>
            {[vendor.address, vendor.state].filter(Boolean).join(", ")}
          </span>
        </div>
      )}

      {/* ── SAM status + certs ── */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="inline-flex items-center gap-1 text-[11px] font-medium">
          <span
            className={cn(
              "inline-block w-1.5 h-1.5 rounded-full",
              samActive ? "bg-emerald-500" : "bg-red-500"
            )}
          />
          <span className={samActive ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}>
            {samActive ? "SAM Active" : "SAM Inactive"}
          </span>
        </span>
        {activeCerts.map((cert) => (
          <CertBadge key={cert} cert={cert} />
        ))}
      </div>

      {/* ── Award stats ── */}
      {(vendor.totalAwardedAmount !== null || vendor.awardCount !== null) && (
        <div className="flex items-center gap-3 flex-wrap text-xs">
          {vendor.totalAwardedAmount !== null && (
            <div className="flex items-center gap-1 text-muted-foreground">
              <DollarSign className="h-3.5 w-3.5 shrink-0" />
              <span className="font-semibold text-foreground">
                {formatAwardAmount(vendor.totalAwardedAmount)}
              </span>
              <span>total awarded</span>
            </div>
          )}
          {vendor.awardCount !== null && (
            <div className="flex items-center gap-1 text-muted-foreground">
              <Briefcase className="h-3.5 w-3.5 shrink-0" />
              <span className="font-semibold text-foreground">
                {vendor.awardCount}
              </span>
              <span>contract{vendor.awardCount !== 1 ? "s" : ""}</span>
            </div>
          )}
        </div>
      )}

      {/* ── Most recent contract description ── */}
      {recentAward?.description && (
        <div className="text-xs text-muted-foreground bg-muted/40 rounded-lg px-2.5 py-2 leading-relaxed">
          <span className="text-foreground/70 font-medium">Recent: </span>
          {truncate(recentAward.description, 60)}
        </div>
      )}

      {/* ── Agencies ── */}
      {agencyNames.length > 0 && (
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Building2 className="h-3.5 w-3.5 shrink-0" />
          <span>{agencyNames.join(", ")}</span>
        </div>
      )}

      {/* ── Contact info ── */}
      {(vendor.pocName || vendor.pocEmail || vendor.pocPhone) && (
        <div className="border-t border-border/50 pt-2.5 space-y-1">
          {vendor.pocName && (
            <div className="flex items-center gap-1.5 text-xs">
              <Users className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <span className="font-medium">{vendor.pocName}</span>
            </div>
          )}
          {vendor.pocEmail && (
            <div className="flex items-center gap-1.5 text-xs">
              <Mail className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <a
                href={`mailto:${vendor.pocEmail}`}
                className="text-blue-500 hover:underline truncate"
              >
                {vendor.pocEmail}
              </a>
            </div>
          )}
          {vendor.pocPhone && (
            <div className="flex items-center gap-1.5 text-xs">
              <Phone className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <span className="text-muted-foreground">{vendor.pocPhone}</span>
            </div>
          )}
        </div>
      )}

      {/* ── Score breakdown toggle ── */}
      {scoreBreakdown && (
        <div className="border-t border-border/50 pt-2">
          <button
            onClick={() => setShowBreakdown((v) => !v)}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors w-full"
          >
            {showBreakdown ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
            <span>{showBreakdown ? "Hide" : "Show"} score breakdown</span>
          </button>

          {showBreakdown && (
            <div className="mt-2.5 space-y-2">
              {SCORE_DIMENSIONS.map((dim) => {
                const raw = scoreBreakdown[dim.key] as number;
                const pct = Math.round((raw / dim.maxPoints) * 100);
                return (
                  <div key={dim.key} className="space-y-0.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-muted-foreground">{dim.label}</span>
                      <span className="font-mono font-medium">
                        {raw}/{dim.maxPoints}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all",
                          dimensionProgressColor(pct)
                        )}
                        style={{ width: `${Math.min(pct, 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── Action buttons ── */}
      <div className="flex gap-2 pt-1">
        <Button
          size="sm"
          variant={inTeamingList ? "destructive" : "default"}
          className={cn(
            "flex-1 h-8 text-xs gap-1.5",
            !inTeamingList &&
              "bg-emerald-600 hover:bg-emerald-700 text-white"
          )}
          onClick={() => onToggleTeaming(matchId, vendor.id)}
        >
          {inTeamingList ? (
            <>
              <UserMinus className="h-3.5 w-3.5" />
              Remove from Teaming
            </>
          ) : (
            <>
              <UserPlus className="h-3.5 w-3.5" />
              Add to Teaming
            </>
          )}
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="flex-1 h-8 text-xs gap-1.5"
          onClick={() => onGenerateOutreach(vendor.id)}
        >
          <Send className="h-3.5 w-3.5" />
          Outreach Email
        </Button>
      </div>
    </div>
  );
}
