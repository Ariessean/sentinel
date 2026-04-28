import { useMemo, useState, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { PageHeader } from "@/components/shared/PageHeader";
import { useOpportunities, useMatchScores, usePipeline, useAddToPipeline } from "@/hooks/useSupabaseData";
import { ScoreBadge } from "@/components/shared/ScoreBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronDown, Search, Eye, Plus, Sparkles, Filter, MapPin, Calendar, Building2, Check, Loader2, Satellite } from "lucide-react";
import { formatCurrency } from "@/components/shared/CountUp";
import { OpportunityDrawer } from "@/components/scanner/OpportunityDrawer";
import { AIMatchModal } from "@/components/modals/AIMatchModal";
import { onAddToPipeline } from "@/lib/supabaseHelpers";
import type { Opportunity, MatchScore } from "@/lib/types";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { ScanModal } from "@/components/modals/ScanModal";
import { EmptyState } from "@/components/shared/EmptyState";

const stagger = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.04, delayChildren: 0.1 } } };
const fadeUp = { hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 180, damping: 22 } } };

export default function OpportunityScanner() {
  const { data: opps = [] } = useOpportunities();
  const { data: scores = [] } = useMatchScores();
  const { data: pipeline = [] } = usePipeline();
  const addMutation = useAddToPipeline();
  const navigate = useNavigate();
  const [scanOpen, setScanOpen] = useState(false);

  const [search, setSearch] = useState("");
  const [naics, setNaics] = useState("all");
  const [agency, setAgency] = useState("all");
  const [setAside, setSetAside] = useState("all");
  const [stateFilter, setStateFilter] = useState("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const [matchOpen, setMatchOpen] = useState(false);
  // Track which opps were just added this session (for instant UI update before query refetches)
  const [justAdded, setJustAdded] = useState<Set<string>>(new Set());

  const scoreMap = useMemo(() => new Map(scores.map((s) => [s.opportunity_id, s])), [scores]);
  const naicsList = useMemo(() => Array.from(new Set(opps.map((o) => o.naics).filter(Boolean))) as string[], [opps]);
  const agencyList = useMemo(() => Array.from(new Set(opps.map((o) => o.department))), [opps]);
  const setAsideList = useMemo(() => Array.from(new Set(opps.map((o) => o.type_of_set_aside).filter(Boolean))) as string[], [opps]);
  const stateList = useMemo(() => Array.from(new Set(opps.map((o) => o.state).filter(Boolean))) as string[], [opps]);

  // Set of opportunity IDs already in pipeline (persisted from DB)
  const pipelineOppIds = useMemo(() => new Set(pipeline.map((p) => p.opportunity_id)), [pipeline]);

  // Combined: in DB OR just added this session
  const isInPipeline = useCallback((oppId: string) => pipelineOppIds.has(oppId) || justAdded.has(oppId), [pipelineOppIds, justAdded]);

  // Shared add-to-pipeline handler for both row button and drawer button
  const handleAddToPipeline = useCallback(async (opp: Opportunity) => {
    if (isInPipeline(opp.id)) {
      toast.info(`"${opp.title}" is already in the pipeline`, {
        action: { label: "View Pipeline →", onClick: () => navigate("/pipeline") },
      });
      return;
    }
    try {
      const result = await addMutation.mutateAsync(opp);
      setJustAdded((prev) => new Set(prev).add(opp.id));
      if (result.alreadyExisted) {
        toast.success("Already in Pipeline — updated", {
          description: `"${opp.title}" record refreshed`,
          action: { label: "View Pipeline →", onClick: () => navigate("/pipeline") },
        });
      } else {
        toast.success(`"${opp.title}" added to pipeline`, {
          description: "Qualified stage → drag to Pursuit when ready",
          action: { label: "View Pipeline →", onClick: () => navigate("/pipeline") },
        });
        // Log activity & create notification
        onAddToPipeline(opp.id, opp.title, result.id ?? "new");
      }
    } catch (err) {
      toast.error("Failed to add to pipeline", { description: err instanceof Error ? err.message : "Unknown error" });
    }
  }, [addMutation, isInPipeline, navigate]);

  const filtered = useMemo(() => {
    return opps.filter((o) => {
      if (naics !== "all" && o.naics !== naics) return false;
      if (agency !== "all" && o.department !== agency) return false;
      if (setAside !== "all" && o.type_of_set_aside !== setAside) return false;
      if (stateFilter !== "all" && o.state !== stateFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        if (!o.title.toLowerCase().includes(q) && !o.solicitation_number.toLowerCase().includes(q) && !o.department.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [opps, naics, agency, setAside, stateFilter, search]);

  const sorted = useMemo(
    () => [...filtered].sort((a, b) => (scoreMap.get(b.id)?.score ?? 0) - (scoreMap.get(a.id)?.score ?? 0)),
    [filtered, scoreMap]
  );

  const open = openId ? opps.find((o) => o.id === openId) : null;
  const openMatch = open ? scoreMap.get(open.id) : null;

  return (
    <motion.div className="space-y-5" variants={stagger} initial="hidden" animate="visible">
      <motion.div variants={fadeUp}>
        <PageHeader
          eyebrow="Module 02 \u00b7 Intelligence"
          title="Opportunity Scanner"
          description="AI-ranked federal solicitations across SAM.gov, GovWin, FedConnect and FBO archive."
          actions={
            <>
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-2 border-border/50 text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground"
                  onClick={() => setScanOpen(true)}
                >
                  <Satellite className="h-3.5 w-3.5" /> Run Scan Now
                </Button>
              </motion.div>
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Button
                  size="sm"
                  className="gap-2 bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#080C14] font-semibold"
                  onClick={() => setMatchOpen(true)}
                >
                  <Sparkles className="h-3.5 w-3.5" /> AI Match
                </Button>
              </motion.div>
            </>
          }
        />
      </motion.div>

      {/* Filters */}
      <motion.div variants={fadeUp} className="glass rounded-xl p-4">
        <div className="flex items-center gap-2 text-[11px] text-[#475569] mb-3">
          <Filter className="h-3.5 w-3.5 text-primary" /> <span className="font-mono uppercase tracking-widest">Filters</span>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-2">
          <div className="col-span-2 lg:col-span-2 relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Keyword, solicitation #, agency..."
              className="pl-10 bg-[rgba(255,255,255,0.03)] border-border/50 text-foreground placeholder:text-muted-foreground/60 focus:border-primary/35 focus:ring-[rgba(56,189,248,0.15)]"
            />
          </div>
          <FilterSelect label="NAICS" value={naics} onChange={setNaics} options={naicsList} />
          <FilterSelect label="Agency" value={agency} onChange={setAgency} options={agencyList} />
          <FilterSelect label="Set-Aside" value={setAside} onChange={setSetAside} options={setAsideList} />
          <FilterSelect label="State" value={stateFilter} onChange={setStateFilter} options={stateList} />
        </div>
      </motion.div>

      {/* Stats bar */}
      <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-[#475569]">
        <span><span className="text-primary font-semibold">{sorted.length}</span> opportunities</span>
        <span className="text-[rgba(255,255,255,0.07)]">\u00b7</span>
        <span><span className="text-[#10B981]">{sorted.filter((o) => (scoreMap.get(o.id)?.score ?? 0) >= 80).length}</span> high-match</span>
        <span className="text-[rgba(255,255,255,0.07)]">\u00b7</span>
        <span>Total ceiling: <span className="text-foreground">{formatCurrency(sorted.reduce((s, o) => s + o.estimated_value, 0))}</span></span>
      </motion.div>

      {/* Table */}
      <motion.div variants={fadeUp} className="glass rounded-xl overflow-hidden">
        {opps.length === 0 ? (
          <EmptyState
            icon={Satellite}
            title="No opportunities yet"
            description="Run your first SAM.gov scan to pull in federal contract opportunities matching TSW Consulting's NAICS codes."
            action={{ label: "Run SAM.gov Scan", onClick: () => setScanOpen(true), icon: Satellite }}
            steps={[
              { number: 1, label: "Scan SAM.gov", active: true },
              { number: 2, label: "AI Score" },
              { number: 3, label: "Add to Pipeline" },
            ]}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/50 bg-[rgba(13,20,33,0.5)] text-left font-mono text-[10px] uppercase tracking-[0.14em] text-[#475569]">
                  <th className="px-4 py-3">Solicitation</th>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3 hidden lg:table-cell">Agency</th>
                  <th className="px-4 py-3 text-right">Ceiling</th>
                  <th className="px-4 py-3 text-center hidden md:table-cell">Deadline</th>
                  <th className="px-4 py-3 text-center">Set-Aside</th>
                  <th className="px-4 py-3 text-center">AI Score</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence>
                  {sorted.map((o, i) => (
                    <OpportunityRow
                      key={o.id}
                      opp={o}
                      match={scoreMap.get(o.id)}
                      onOpen={() => setOpenId(o.id)}
                      onAddToPipeline={handleAddToPipeline}
                      inPipeline={isInPipeline(o.id)}
                      isAdding={addMutation.isPending && addMutation.variables?.id === o.id}
                      index={i}
                    />
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}
      </motion.div>

      <OpportunityDrawer
        opp={open ?? null}
        match={openMatch ?? null}
        onClose={() => setOpenId(null)}
        onAddToPipeline={open ? () => { void handleAddToPipeline(open); } : undefined}
        isInPipeline={open ? isInPipeline(open.id) : false}
        isAddingToPipeline={addMutation.isPending}
      />
      <AIMatchModal open={matchOpen} onClose={() => setMatchOpen(false)} />
      <ScanModal open={scanOpen} onClose={() => setScanOpen(false)} />
    </motion.div>
  );
}

function FilterSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="bg-[rgba(255,255,255,0.03)] border-border/50 text-muted-foreground">
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent className="bg-card border-border/50 text-foreground">
        <SelectItem value="all">All {label}</SelectItem>
        {options.map((o) => (
          <SelectItem key={o} value={o}>{o}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function OpportunityRow({ opp, match, onOpen, onAddToPipeline, inPipeline, isAdding, index }: {
  opp: Opportunity; match?: MatchScore; onOpen: () => void;
  onAddToPipeline: (opp: Opportunity) => void;
  inPipeline: boolean; isAdding: boolean; index: number;
}) {
  const days = Math.max(0, Math.ceil((new Date(opp.response_deadline).getTime() - Date.now()) / 86_400_000));
  const score = match?.score ?? 0;

  return (
    <motion.tr
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.02, 0.5), type: "spring", stiffness: 200, damping: 26 }}
      className="border-b border-border/30 hover:bg-[rgba(56,189,248,0.04)] transition-colors cursor-pointer"
      onClick={onOpen}
    >
      <td className="px-4 py-3 font-mono text-xs text-primary whitespace-nowrap">{opp.solicitation_number}</td>
      <td className="px-4 py-3">
        <div className="font-medium leading-tight text-foreground">{opp.title}</div>
        <div className="mt-0.5 font-mono text-[10px] text-[#475569] inline-flex items-center gap-2">
          <span className="inline-flex items-center gap-1"><Building2 className="h-3 w-3" />{opp.naics}</span>
          {opp.state && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{opp.state}</span>}
        </div>
      </td>
      <td className="px-4 py-3 text-xs text-muted-foreground hidden lg:table-cell">{opp.department}</td>
      <td className="px-4 py-3 text-right font-mono text-sm text-foreground">{formatCurrency(opp.estimated_value)}</td>
      <td className="px-4 py-3 text-center hidden md:table-cell">
        <div className="inline-flex flex-col items-center">
          <span className={`font-display text-sm font-semibold ${days <= 3 ? "text-[#EF4444]" : days <= 7 ? "text-[#F59E0B]" : "text-foreground"}`}>
            {days}d
          </span>
          <span className="font-mono text-[10px] text-[#475569] inline-flex items-center gap-1">
            <Calendar className="h-2.5 w-2.5" />
            {new Date(opp.response_deadline).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
          </span>
        </div>
      </td>
      <td className="px-4 py-3 text-center">
        <span className="inline-flex rounded-md bg-foreground/[0.04] px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground ring-1 ring-[rgba(255,255,255,0.07)]">
          {opp.type_of_set_aside}
        </span>
      </td>
      <td className="px-4 py-3 text-center"><ScoreBadge score={score} /></td>
      <td className="px-4 py-3 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="ghost" className="h-7 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground hover:bg-foreground/[0.04]" onClick={onOpen}>
            <Eye className="h-3 w-3" /> Analyze
          </Button>
          <Button
            size="sm"
            className={`h-7 px-2 text-xs gap-1 ${
              inPipeline
                ? "bg-[rgba(16,185,129,0.12)] text-[#10B981] ring-1 ring-[rgba(16,185,129,0.25)]"
                : "bg-primary/[0.08] text-primary hover:bg-[rgba(56,189,248,0.15)] ring-1 ring-[rgba(56,189,248,0.2)]"
            }`}
            onClick={(e) => { e.stopPropagation(); onAddToPipeline(opp); }}
            disabled={isAdding || inPipeline}
          >
            {isAdding ? <Loader2 className="h-3 w-3 animate-spin" /> : inPipeline ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
            {inPipeline ? "In Pipeline" : "Pipeline"}
          </Button>
        </div>
      </td>
    </motion.tr>
  );
}
