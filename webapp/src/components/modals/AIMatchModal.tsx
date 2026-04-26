import { useState, useCallback, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Sparkles, X, CheckCircle2, AlertTriangle, Loader2, Brain, Zap, Target, ArrowRight, ExternalLink } from "lucide-react";
import { api } from "@/lib/api";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { useOpportunities, useMatchScores } from "@/hooks/useSupabaseData";
import { onAIScoreComplete } from "@/lib/supabaseHelpers";

interface ScoreResult { opportunity_id: string; score_total: number; explanation_jsonb: Record<string, unknown>; recommended_action: string; risk_flags: string[]; gap_analysis: string; }
interface MatchResult { scores: ScoreResult[]; scored: number; model: string; timestamp: string; }
type MatchPhase = "idle" | "scoring" | "saving" | "done" | "error";

const backdrop = { hidden: { opacity: 0 }, visible: { opacity: 1 }, exit: { opacity: 0 } };
const modal = {
  hidden: { opacity: 0, scale: 0.95, y: 20, filter: "blur(4px)" },
  visible: { opacity: 1, scale: 1, y: 0, filter: "blur(0px)", transition: { type: "spring" as const, stiffness: 200, damping: 24 } },
  exit: { opacity: 0, scale: 0.97, y: 10, filter: "blur(4px)", transition: { duration: 0.15 } },
};

export function AIMatchModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data: opps = [] } = useOpportunities();
  const { data: existingScores = [] } = useMatchScores();
  const [phase, setPhase] = useState<MatchPhase>("idle");
  const [result, setResult] = useState<MatchResult | null>(null);
  const [savedCount, setSavedCount] = useState(0);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [scoreAll, setScoreAll] = useState(false);

  const scoredIds = new Set(existingScores.map((s) => s.opportunity_id));
  const unscoredOpps = opps.filter((o) => !scoredIds.has(o.id));
  const oppsToScore = scoreAll ? opps : unscoredOpps;

  const runMatch = useCallback(async () => {
    if (oppsToScore.length === 0) return;
    setPhase("scoring"); setError(null); setResult(null); setSavedCount(0); setProgress(0);
    const matchStartTime = Date.now();
    try {
      const batchSize = 10; const allScores: ScoreResult[] = []; const batches: (typeof oppsToScore)[] = [];
      for (let i = 0; i < oppsToScore.length; i += batchSize) batches.push(oppsToScore.slice(i, i + batchSize));
      for (let bIdx = 0; bIdx < batches.length; bIdx++) {
        const batch = batches[bIdx];
        const payload = batch.map((o) => ({ id: o.id, title: o.title, department: o.department, naics_code: o.naics, type_of_set_aside: o.type_of_set_aside, estimated_value: o.estimated_value, description: o.description, state: o.state }));
        const resp = await api.post<MatchResult>("/api/actions/ai-score", { opportunities: payload });
        allScores.push(...(resp.scores || []));
        setProgress(Math.round(((bIdx + 1) / batches.length) * 100));
      }
      const matchResult: MatchResult = { scores: allScores, scored: allScores.length, model: allScores[0]?.explanation_jsonb?.model as string ?? "heuristic", timestamp: new Date().toISOString() };
      setResult(matchResult); setPhase("saving");
      if (isSupabaseConfigured && supabase && allScores.length > 0) {
        let saved = 0;
        for (const score of allScores) {
          try { const { error: e } = await supabase.from("match_scores").upsert({ opportunity_id: score.opportunity_id, score_total: score.score_total, explanation_jsonb: score.explanation_jsonb, recommended_action: score.recommended_action, risk_flags: score.risk_flags, gap_analysis: score.gap_analysis }, { onConflict: "opportunity_id" }); if (!e) saved++; } catch (_err) { /* ignore individual save errors */ }
        }
        setSavedCount(saved);
      } else { setSavedCount(allScores.length); }
      await queryClient.invalidateQueries({ queryKey: ["match_scores"] });
      await queryClient.invalidateQueries({ queryKey: ["opportunities"] });
      setPhase("done");
      const topScore = allScores.length > 0 ? Math.round(Math.max(...allScores.map(s => s.score_total)) * 100) : undefined;
      onAIScoreComplete({ scored: allScores.length, model: matchResult.model, tokensUsed: 0, durationMs: Date.now() - matchStartTime, topScore });
    } catch (err: unknown) { setError(err instanceof Error ? err.message : "Scoring failed"); setPhase("error"); }
  }, [oppsToScore, queryClient]);

  const handleClose = () => { setPhase("idle"); setResult(null); setError(null); setScoreAll(false); onClose(); };
  const handleViewScores = () => { handleClose(); navigate("/scanner"); };
  useEffect(() => { if (!open) return; document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = ""; }; }, [open]);

  if (!open) return null;

  const pursueCount = result?.scores.filter((s) => s.recommended_action === "pursue").length ?? 0;
  const watchCount = result?.scores.filter((s) => s.recommended_action === "watch").length ?? 0;
  const skipCount = result?.scores.filter((s) => s.recommended_action === "skip").length ?? 0;
  const avgScore = result && result.scores.length > 0 ? Math.round((result.scores.reduce((s, r) => s + r.score_total * 100, 0) / result.scores.length)) : 0;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[9999] flex items-center justify-center p-4" onClick={handleClose}
          variants={backdrop} initial="hidden" animate="visible" exit="exit">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
          <motion.div variants={modal} className="relative w-full max-w-lg rounded-2xl border border-border/50 bg-card shadow-2xl max-h-[calc(100dvh-48px)] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border/50 px-4 sm:px-6 py-3 sm:py-4 shrink-0">
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg bg-[rgba(167,139,250,0.12)] ring-1 ring-[rgba(167,139,250,0.2)] shrink-0">
                  <Brain className="h-4 w-4 text-[#A78BFA]" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-foreground truncate">AI Opportunity Matcher</h2>
                  <p className="text-[10px] sm:text-[11px] font-mono text-[#475569] truncate">GPT-4o-mini \u00b7 TSW Consulting Profile</p>
                </div>
              </div>
              <button onClick={handleClose} className="flex h-7 w-7 items-center justify-center rounded-md border border-border/50 text-[#475569] hover:bg-foreground/[0.04] hover:text-foreground transition shrink-0 ml-2">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Body */}
            <div className="px-4 sm:px-6 py-4 sm:py-5 space-y-4 overflow-y-auto flex-1">
              {phase === "idle" && (
                <>
                  <div className="rounded-xl border border-border/50 bg-[rgba(255,255,255,0.02)] p-3 sm:p-4 space-y-3">
                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                      Scores each opportunity against TSW Consulting's capabilities using AI analysis. Results appear as <strong className="text-foreground">AI Score badges</strong> on the Opportunity Scanner.
                    </p>
                    <div className="grid grid-cols-2 gap-2 text-[10px] sm:text-[11px] font-mono">
                      <div className="flex items-center gap-2 text-[#475569]"><Target className="h-3 w-3 shrink-0" /> {opps.length} opportunities</div>
                      <div className="flex items-center gap-2 text-[#475569]"><Zap className="h-3 w-3 shrink-0" /> {unscoredOpps.length} unscored</div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[rgba(167,139,250,0.2)] bg-[rgba(167,139,250,0.04)] p-3">
                    <p className="text-[10px] font-mono uppercase tracking-wider text-[#A78BFA] mb-2">Where results go</p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
                      <span className="inline-flex items-center gap-1 rounded-md bg-[rgba(167,139,250,0.12)] px-1.5 py-0.5 text-[#A78BFA] font-medium ring-1 ring-[rgba(167,139,250,0.2)]">AI Analysis</span>
                      <ArrowRight className="h-3 w-3 text-[#A78BFA]/50" />
                      <span className="inline-flex items-center gap-1 rounded-md bg-[rgba(16,185,129,0.12)] px-1.5 py-0.5 text-[#10B981] font-medium ring-1 ring-[rgba(16,185,129,0.2)]">Scanner Scores</span>
                      <ArrowRight className="h-3 w-3 text-[#A78BFA]/50" />
                      <span className="inline-flex items-center gap-1 rounded-md bg-primary/[0.12] px-1.5 py-0.5 text-primary font-medium ring-1 ring-[rgba(56,189,248,0.2)]">Pipeline Ranking</span>
                    </div>
                  </div>

                  {unscoredOpps.length > 0 && (
                    <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}>
                      <Button onClick={runMatch} className="w-full gap-2 bg-[#A78BFA] hover:bg-[#C4B5FD] text-[#080C14] font-semibold h-10">
                        <Sparkles className="h-4 w-4" /> Score {unscoredOpps.length} Unscored Opportunities
                      </Button>
                    </motion.div>
                  )}
                  {opps.length > 0 && (
                    <Button onClick={() => { setScoreAll(true); setTimeout(runMatch, 0); }} variant="outline" className="w-full gap-2 h-9 text-sm border-border/50 text-muted-foreground hover:bg-foreground/[0.04]">
                      <Sparkles className="h-3.5 w-3.5" /> Re-score All {opps.length} Opportunities
                    </Button>
                  )}
                  {opps.length === 0 && <div className="text-center py-4 text-sm text-muted-foreground">No opportunities found. Run a SAM.gov scan first.</div>}
                </>
              )}

              {(phase === "scoring" || phase === "saving") && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Loader2 className="h-5 w-5 animate-spin text-[#A78BFA] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">{phase === "scoring" ? "Running AI analysis\u2026" : "Saving scores\u2026"}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 break-words">{phase === "scoring" ? `Scoring ${oppsToScore.length} opportunities against company profile` : "Writing match scores to database"}</p>
                    </div>
                  </div>
                  <div className="h-1.5 rounded-full bg-foreground/[0.04] overflow-hidden">
                    <motion.div className="h-full rounded-full bg-[#A78BFA]" initial={{ width: "0%" }} animate={{ width: `${phase === "saving" ? 95 : progress}%` }} transition={{ duration: 0.5 }} />
                  </div>
                  <p className="text-[10px] font-mono text-[#475569] text-center">{phase === "saving" ? "Writing to Supabase\u2026" : `${progress}% complete`}</p>
                </div>
              )}

              {phase === "done" && result && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-[#10B981] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#10B981]">AI Matching Complete</p>
                      <p className="text-[10px] font-mono text-[#475569] truncate">Model: {result.model} \u00b7 {savedCount} scores saved</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { val: avgScore, label: "Avg Score", color: "#94A3B8", border: "rgba(255,255,255,0.07)", bg: "rgba(255,255,255,0.02)" },
                      { val: pursueCount, label: "Pursue", color: "#10B981", border: "rgba(16,185,129,0.2)", bg: "rgba(16,185,129,0.04)" },
                      { val: watchCount, label: "Watch", color: "#F59E0B", border: "rgba(245,158,11,0.2)", bg: "rgba(245,158,11,0.04)" },
                      { val: skipCount, label: "Skip", color: "#475569", border: "rgba(255,255,255,0.07)", bg: "rgba(255,255,255,0.02)" },
                    ].map((s) => (
                      <div key={s.label} className="rounded-xl p-2.5 sm:p-3 text-center" style={{ border: `1px solid ${s.border}`, background: s.bg }}>
                        <p className="text-lg sm:text-xl font-bold font-mono" style={{ color: s.color }}>{s.val}</p>
                        <p className="text-[9px] sm:text-[10px] text-[#475569] uppercase tracking-wider mt-0.5">{s.label}</p>
                      </div>
                    ))}
                  </div>

                  {result.scores.length > 0 && (
                    <div className="rounded-xl border border-border/50 bg-[rgba(255,255,255,0.02)] p-3 space-y-2 max-h-36 sm:max-h-48 overflow-y-auto">
                      <p className="text-[10px] font-mono text-[#475569] uppercase tracking-wider">Top Matches</p>
                      {[...result.scores].sort((a, b) => b.score_total - a.score_total).slice(0, 5).map((score, i) => {
                        const opp = opps.find((o) => o.id === score.opportunity_id);
                        const ds = Math.round(score.score_total * 100);
                        return (
                          <div key={i} className="flex items-start sm:items-center gap-2 text-xs">
                            <span className={`font-mono font-bold text-xs shrink-0 w-8 text-right ${ds >= 75 ? "text-[#10B981]" : ds >= 55 ? "text-[#F59E0B]" : "text-[#475569]"}`}>{ds}</span>
                            <div className="min-w-0 flex-1">
                              <p className="font-medium text-foreground truncate">{opp?.title ?? score.opportunity_id}</p>
                              <p className="text-[#475569] text-[10px] line-clamp-2 sm:truncate">{String(score.explanation_jsonb?.summary ?? score.recommended_action)}</p>
                            </div>
                            <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-[9px] font-mono uppercase ${score.recommended_action === "pursue" ? "bg-[rgba(16,185,129,0.12)] text-[#10B981]" : score.recommended_action === "watch" ? "bg-[rgba(245,158,11,0.12)] text-[#F59E0B]" : "bg-foreground/[0.04] text-[#475569]"}`}>
                              {score.recommended_action}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="rounded-xl border border-[rgba(167,139,250,0.2)] bg-[rgba(167,139,250,0.04)] p-3 space-y-2">
                    <p className="text-[10px] font-mono uppercase tracking-wider text-[#A78BFA] flex items-center gap-1.5"><CheckCircle2 className="h-3 w-3" /> Scores saved to</p>
                    <div className="grid grid-cols-1 gap-1.5 text-xs">
                      {[
                        { dot: "#A78BFA", label: "Opportunity Scanner", desc: "\u2014 AI Score column updated" },
                        { dot: "#38BDF8", label: "Opportunity Drawer", desc: "\u2014 reasoning & gap analysis visible" },
                        { dot: "#10B981", label: "Command Center", desc: "\u2014 KPIs refreshed" },
                      ].map((r) => (
                        <div key={r.label} className="flex items-center gap-2">
                          <span className="h-1.5 w-1.5 rounded-full shrink-0" style={{ background: r.dot }} />
                          <span className="text-foreground font-medium">{r.label}</span>
                          <span className="text-[#475569]">{r.desc}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button onClick={handleClose} variant="outline" className="flex-1 h-9 text-sm border-border/50 text-muted-foreground hover:bg-foreground/[0.04]">Close</Button>
                    <Button onClick={handleViewScores} className="flex-1 h-9 text-sm gap-2 bg-[#A78BFA] hover:bg-[#C4B5FD] text-[#080C14] font-semibold">
                      View Scores in Scanner <ExternalLink className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </motion.div>
              )}

              {phase === "error" && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="h-5 w-5 text-[#EF4444] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#EF4444]">Scoring Failed</p>
                      <p className="text-xs text-muted-foreground mt-0.5 break-words">{error}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={runMatch} variant="outline" className="flex-1 h-9 text-sm gap-2 border-border/50 text-muted-foreground hover:bg-foreground/[0.04]"><Sparkles className="h-3.5 w-3.5" /> Retry</Button>
                    <Button onClick={handleClose} variant="outline" className="flex-1 h-9 text-sm border-border/50 text-muted-foreground hover:bg-foreground/[0.04]">Close</Button>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="border-t border-border/50 px-4 sm:px-6 py-2.5 sm:py-3 flex items-center gap-2 text-[10px] font-mono text-[#475569] shrink-0">
              <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${phase === "done" ? "bg-[#10B981]" : phase === "error" ? "bg-[#EF4444]" : "bg-[#A78BFA] animate-pulse"}`} />
              <span className="truncate">
                {phase === "idle" ? "Ready" : phase === "scoring" ? "AI scoring in progress\u2026" : phase === "saving" ? "Writing scores\u2026" : phase === "done" ? `${result?.scored ?? 0} scored at ${new Date(result?.timestamp ?? "").toLocaleTimeString()}` : "Error"}
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
