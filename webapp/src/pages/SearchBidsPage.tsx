import { useState, useCallback, useRef, useEffect } from "react";
import { Search, Filter, ExternalLink, Calendar, Building2, Tag, ChevronLeft, ChevronRight, Loader2, Radar, X, ArrowUpRight, Clock, DollarSign, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/shared/PageHeader";

// ── Types ──────────────────────────────────────────────────────────────────
interface SamOpportunity {
  noticeId: string;
  title: string;
  department?: string;
  subtierAgency?: string;
  office?: string;
  postedDate?: string;
  responseDeadLine?: string;
  naicsCode?: string;
  classificationCode?: string;
  typeOfSetAside?: string;
  typeOfSetAsideDescription?: string;
  type?: string;
  baseType?: string;
  solicitationNumber?: string;
  fullParentPathName?: string;
  uiLink?: string;
  description?: string;
  award?: { amount?: number; awardee?: { name?: string } };
  pointOfContact?: Array<{ fullName?: string; email?: string; phone?: string }>;
  placeOfPerformance?: { city?: { name?: string }; state?: { code?: string } };
  archiveDate?: string;
}

interface SearchState {
  results: SamOpportunity[];
  total: number;
  loading: boolean;
  error: string | null;
  offset: number;
  hasSearched: boolean;
}

// ── Constants ──────────────────────────────────────────────────────────────
const PAGE_SIZE = 25;

const NAICS_PRESETS = [
  { code: "541512", label: "Computer Systems Design" },
  { code: "541519", label: "Other Computer Services" },
  { code: "541611", label: "Admin Management Consulting" },
  { code: "518210", label: "Data Processing & Hosting" },
  { code: "541511", label: "Custom Programming" },
  { code: "541330", label: "Engineering Services" },
];

const SET_ASIDE_OPTIONS = [
  { value: "", label: "All Set-Asides" },
  { value: "SBA", label: "Small Business" },
  { value: "8a", label: "8(a)" },
  { value: "8AN", label: "8(a) Sole Source" },
  { value: "SDVOSBC", label: "Service-Disabled Vet" },
  { value: "HZC", label: "HUBZone" },
  { value: "WOSB", label: "Women-Owned SB" },
  { value: "VSA", label: "Vet Set-Aside" },
];

const NOTICE_TYPES: Record<string, { label: string; color: string }> = {
  p: { label: "Presolicitation", color: "text-amber-500 bg-amber-500/10 border-amber-500/20" },
  o: { label: "Solicitation", color: "text-primary bg-primary/10 border-primary/20" },
  k: { label: "Combined", color: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20" },
  r: { label: "Sources Sought", color: "text-violet-500 bg-violet-500/10 border-violet-500/20" },
  s: { label: "Special Notice", color: "text-muted-foreground bg-muted/50 border-border" },
  i: { label: "Intent to Bundle", color: "text-rose-500 bg-rose-500/10 border-rose-500/20" },
  a: { label: "Award Notice", color: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20" },
};

// ── Helpers ──────────────────────────────────────────────────────────────
function formatDate(d?: string) {
  if (!d) return "—";
  try { return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); }
  catch { return d; }
}
function daysUntil(d?: string) {
  if (!d) return null;
  try { return Math.ceil((new Date(d).getTime() - Date.now()) / 86_400_000); }
  catch { return null; }
}

// ── Component ──────────────────────────────────────────────────────────────
export default function SearchBidsPage() {
  const [keyword, setKeyword] = useState("");
  const [naics, setNaics] = useState("");
  const [setAside, setSetAside] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<SearchState>({
    results: [], total: 0, loading: false, error: null, offset: 0, hasSearched: false,
  });

  const search = useCallback(async (offset = 0) => {
    setState((s) => ({ ...s, loading: true, error: null, offset }));
    try {
      const params = new URLSearchParams();
      if (keyword.trim()) params.set("q", keyword.trim());
      if (naics.trim()) params.set("naics", naics.trim());
      if (setAside) params.set("typeOfSetAside", setAside);
      params.set("limit", String(PAGE_SIZE));
      params.set("offset", String(offset));
      const backendUrl = import.meta.env.VITE_BACKEND_URL || "";
      const res = await fetch(`${backendUrl}/api/sam/opportunities?${params}`, {
        headers: { Accept: "application/json" },
        credentials: "include",
      });
      const json = await res.json();
      const data = json.data || json;
      setState({
        results: data.opportunitiesData || [],
        total: data.totalRecords || 0,
        loading: false,
        error: null,
        offset,
        hasSearched: true,
      });
    } catch (err) {
      setState((s) => ({ ...s, loading: false, error: err instanceof Error ? err.message : "Search failed", hasSearched: true }));
    }
  }, [keyword, naics, setAside]);

  const onSubmit = (e: React.FormEvent) => { e.preventDefault(); search(0); };
  const page = Math.floor(state.offset / PAGE_SIZE) + 1;
  const totalPages = Math.ceil(state.total / PAGE_SIZE);

  // Auto-focus search on mount
  useEffect(() => { inputRef.current?.focus(); }, []);

  return (
    <div className="space-y-6 pb-32 sm:pb-6">
      <PageHeader
        eyebrow="SAM.GOV · LIVE API"
        title="Find Federal Bids"
        description="Search active government contract opportunities using SAM.gov. Your CAGE ID and API key are pre-configured."
      />

      {/* ── Credential chips ── */}
      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-emerald-500">
          <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" /> Live
        </span>
        <span className="rounded-full border border-border bg-card px-2.5 py-1 text-muted-foreground">
          CAGE <span className="text-primary font-semibold">1Z5U9</span>
        </span>
        <span className="rounded-full border border-border bg-card px-2.5 py-1 text-muted-foreground">
          UEI <span className="text-primary font-semibold">DK4ACKXK4D33</span>
        </span>
        <span className="rounded-full border border-border bg-card px-2.5 py-1 text-muted-foreground">
          TSW Consulting, Inc.
        </span>
      </div>

      {/* ── Search Bar ── */}
      <form onSubmit={onSubmit} className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={inputRef}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Search by keyword, agency, solicitation number..."
            className="h-12 pl-12 pr-28 text-base bg-card border-border rounded-xl shadow-sm focus:border-primary/50 focus:ring-2 focus:ring-primary/20"
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 gap-1 text-muted-foreground hover:text-foreground"
              onClick={() => setShowFilters(!showFilters)}
            >
              <Filter className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Filters</span>
            </Button>
            <Button type="submit" size="sm" className="h-8 gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg">
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search</span>
            </Button>
          </div>
        </div>

        {/* ── NAICS Quick Chips ── */}
        <div className="flex flex-wrap gap-1.5">
          {NAICS_PRESETS.map((n) => (
            <button
              key={n.code}
              type="button"
              onClick={() => { setNaics(naics === n.code ? "" : n.code); }}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-mono transition-all ${
                naics === n.code
                  ? "border-primary/40 bg-primary/10 text-primary font-semibold"
                  : "border-border bg-card text-muted-foreground hover:border-primary/25 hover:text-foreground"
              }`}
            >
              <Tag className="h-2.5 w-2.5" />
              {n.code}
              {naics === n.code && <X className="h-2.5 w-2.5 ml-0.5" />}
            </button>
          ))}
        </div>

        {/* ── Expanded Filters ── */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-border bg-card p-4">
                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-muted-foreground mb-1.5">NAICS Code</label>
                  <Input
                    value={naics}
                    onChange={(e) => setNaics(e.target.value)}
                    placeholder="e.g. 541512"
                    className="h-9 text-sm bg-background border-border"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-muted-foreground mb-1.5">Set-Aside Type</label>
                  <select
                    value={setAside}
                    onChange={(e) => setSetAside(e.target.value)}
                    className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground focus:border-primary/50 focus:ring-2 focus:ring-primary/20 focus:outline-none"
                  >
                    {SET_ASIDE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-9 w-full border-border text-muted-foreground hover:text-foreground"
                    onClick={() => { setKeyword(""); setNaics(""); setSetAside(""); }}
                  >
                    Clear All
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </form>

      {/* ── Results Section ── */}
      {state.loading && (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground font-mono">Searching SAM.gov...</p>
        </div>
      )}

      {state.error && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          <p className="font-semibold">Search failed</p>
          <p className="mt-1 text-destructive/80">{state.error}</p>
        </div>
      )}

      {!state.loading && state.hasSearched && !state.error && (
        <>
          {/* Result count */}
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">{state.total.toLocaleString()}</span> opportunities found
              {naics && <span className="ml-1">for NAICS {naics}</span>}
            </p>
            {totalPages > 1 && (
              <p className="text-[11px] font-mono text-muted-foreground">
                Page {page} of {totalPages}
              </p>
            )}
          </div>

          {/* Result Cards */}
          {state.results.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
              <Radar className="h-10 w-10 text-muted-foreground/30" />
              <p className="text-sm text-muted-foreground">No opportunities match your search.</p>
              <p className="text-[12px] text-muted-foreground/60">Try broadening your keywords or removing filters.</p>
            </div>
          ) : (
            <motion.div
              className="space-y-2"
              initial="hidden"
              animate="visible"
              variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.04 } } }}
            >
              {state.results.map((opp) => {
                const days = daysUntil(opp.responseDeadLine);
                const isExpanded = expandedId === opp.noticeId;
                const noticeType = NOTICE_TYPES[opp.type?.toLowerCase() || ""] || NOTICE_TYPES["o"];
                const urgency = days !== null && days <= 7 ? "text-destructive" : days !== null && days <= 14 ? "text-amber-500" : "text-muted-foreground";
                return (
                  <motion.div
                    key={opp.noticeId}
                    variants={{
                      hidden: { opacity: 0, y: 12 },
                      visible: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 200, damping: 24 } },
                    }}
                    className="group rounded-xl border border-border bg-card p-4 transition-all hover:border-primary/25 hover:shadow-md cursor-pointer"
                    onClick={() => setExpandedId(isExpanded ? null : opp.noticeId)}
                  >
                    {/* Top row: badges */}
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      {noticeType && (
                        <span className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-mono font-semibold ${noticeType.color}`}>
                          {noticeType.label}
                        </span>
                      )}
                      {opp.typeOfSetAsideDescription && (
                        <span className="inline-flex items-center rounded-md border border-violet-500/20 bg-violet-500/10 px-1.5 py-0.5 text-[10px] font-mono text-violet-500">
                          {opp.typeOfSetAsideDescription}
                        </span>
                      )}
                      {opp.naicsCode && (
                        <span className="rounded-md border border-border bg-background px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
                          NAICS {opp.naicsCode}
                        </span>
                      )}
                    </div>

                    {/* Title */}
                    <h3 className="text-[15px] font-semibold text-foreground leading-snug mb-1.5 line-clamp-2 group-hover:text-primary transition-colors">
                      {opp.title}
                    </h3>

                    {/* Meta row */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-muted-foreground">
                      {(opp.department || opp.subtierAgency) && (
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="h-3 w-3" />
                          {opp.subtierAgency || opp.department}
                        </span>
                      )}
                      {opp.postedDate && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          Posted {formatDate(opp.postedDate)}
                        </span>
                      )}
                      {opp.responseDeadLine && (
                        <span className={`inline-flex items-center gap-1 font-semibold ${urgency}`}>
                          <Clock className="h-3 w-3" />
                          Due {formatDate(opp.responseDeadLine)}
                          {days !== null && days >= 0 && <span className="text-[10px]">({days}d)</span>}
                        </span>
                      )}
                      {opp.solicitationNumber && (
                        <span className="font-mono text-[11px] text-muted-foreground/70">
                          {opp.solicitationNumber}
                        </span>
                      )}
                    </div>

                    {/* Expanded details */}
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <div className="mt-3 pt-3 border-t border-border space-y-3">
                            {opp.description && (
                              <p className="text-[13px] text-muted-foreground leading-relaxed line-clamp-4">
                                {opp.description.replace(/<[^>]*>/g, "").slice(0, 500)}
                              </p>
                            )}

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                              {opp.award?.amount && (
                                <div className="rounded-lg border border-border bg-background p-2">
                                  <div className="text-muted-foreground mb-0.5">Award Value</div>
                                  <div className="font-mono font-semibold text-foreground">
                                    ${(opp.award.amount / 1_000_000).toFixed(1)}M
                                  </div>
                                </div>
                              )}
                              {opp.classificationCode && (
                                <div className="rounded-lg border border-border bg-background p-2">
                                  <div className="text-muted-foreground mb-0.5">PSC Code</div>
                                  <div className="font-mono font-semibold text-foreground">{opp.classificationCode}</div>
                                </div>
                              )}
                              {opp.placeOfPerformance?.state?.code && (
                                <div className="rounded-lg border border-border bg-background p-2">
                                  <div className="text-muted-foreground mb-0.5">Location</div>
                                  <div className="font-mono font-semibold text-foreground">
                                    {opp.placeOfPerformance.city?.name ? `${opp.placeOfPerformance.city.name}, ` : ""}
                                    {opp.placeOfPerformance.state.code}
                                  </div>
                                </div>
                              )}
                              {opp.archiveDate && (
                                <div className="rounded-lg border border-border bg-background p-2">
                                  <div className="text-muted-foreground mb-0.5">Archive Date</div>
                                  <div className="font-mono font-semibold text-foreground">{formatDate(opp.archiveDate)}</div>
                                </div>
                              )}
                            </div>

                            {/* Contact info */}
                            {opp.pointOfContact && opp.pointOfContact.length > 0 && (
                              <div className="text-[12px]">
                                <span className="text-muted-foreground">Contact: </span>
                                <span className="text-foreground">
                                  {opp.pointOfContact[0].fullName}
                                  {opp.pointOfContact[0].email && ` · ${opp.pointOfContact[0].email}`}
                                </span>
                              </div>
                            )}

                            {/* Actions */}
                            <div className="flex gap-2">
                              {opp.uiLink && (
                                <a
                                  href={opp.uiLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/5 px-3 py-1.5 text-[12px] font-medium text-primary hover:bg-primary/10 transition"
                                >
                                  <ExternalLink className="h-3 w-3" />
                                  View on SAM.gov
                                </a>
                              )}
                              <a
                                href={`https://sam.gov/opp/${opp.noticeId}/view`}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-[12px] font-medium text-muted-foreground hover:text-foreground hover:border-primary/25 transition"
                              >
                                <ArrowUpRight className="h-3 w-3" />
                                SAM.gov Direct
                              </a>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </motion.div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => search(state.offset - PAGE_SIZE)}
                className="gap-1 border-border"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Prev
              </Button>
              <span className="text-sm font-mono text-muted-foreground">
                {page} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => search(state.offset + PAGE_SIZE)}
                className="gap-1 border-border"
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}
        </>
      )}

      {/* ── Empty State (before first search) ── */}
      {!state.hasSearched && !state.loading && (
        <div className="flex flex-col items-center justify-center py-16 gap-4 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 border border-primary/20">
            <Sparkles className="h-8 w-8 text-primary" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-foreground mb-1">Start Searching</h3>
            <p className="text-[13px] text-muted-foreground max-w-sm">
              Enter keywords, select a NAICS code, or use the filters to find
              federal contract opportunities from SAM.gov.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 mt-2">
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 border-border text-muted-foreground hover:text-foreground"
              onClick={() => { setNaics("541512"); search(0); }}
            >
              <Tag className="h-3 w-3" /> IT Services (541512)
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 border-border text-muted-foreground hover:text-foreground"
              onClick={() => { setKeyword("cybersecurity"); search(0); }}
            >
              <Search className="h-3 w-3" /> Cybersecurity
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 border-border text-muted-foreground hover:text-foreground"
              onClick={() => { setKeyword("cloud"); search(0); }}
            >
              <Search className="h-3 w-3" /> Cloud
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
