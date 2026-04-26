import { useState, useCallback, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Activity, X, CheckCircle2, AlertTriangle, Loader2, Satellite, Database, Clock, ArrowRight, ExternalLink } from "lucide-react";
import { api } from "@/lib/api";
import { onScanComplete } from "@/lib/supabaseHelpers";

interface ScanResult {
  opportunities: Array<Record<string, unknown>>;
  totalScanned: number;
  newCount: number;
  savedCount?: number;
  naicsSearched: string[];
  errors?: string[];
  timestamp: string;
}

type ScanPhase = "idle" | "scanning" | "saving" | "done" | "error";

const backdrop = { hidden: { opacity: 0 }, visible: { opacity: 1 }, exit: { opacity: 0 } };
const modal = {
  hidden: { opacity: 0, scale: 0.95, y: 20, filter: "blur(4px)" },
  visible: { opacity: 1, scale: 1, y: 0, filter: "blur(0px)", transition: { type: "spring" as const, stiffness: 200, damping: 24 } },
  exit: { opacity: 0, scale: 0.97, y: 10, filter: "blur(4px)", transition: { duration: 0.15 } },
};

export function ScanModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [phase, setPhase] = useState<ScanPhase>("idle");
  const [result, setResult] = useState<ScanResult | null>(null);
  const [savedCount, setSavedCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [progressMsg, setProgressMsg] = useState("");

  const runScan = useCallback(async () => {
    setPhase("scanning"); setError(null); setResult(null); setSavedCount(0);
    const scanStartTime = Date.now();
    let finalSaved = 0;
    setProgressMsg("Querying SAM.gov API across target NAICS codes\u2026");
    try {
      const scanData = await api.post<ScanResult>("/api/actions/scan", { days: 30 });
      setResult(scanData);
      setProgressMsg(`Found ${scanData.newCount} opportunities. Saving to database\u2026`);
      setPhase("saving");
      const backendSaved = scanData.savedCount ?? scanData.opportunities.length;
      setSavedCount(backendSaved); finalSaved = backendSaved;
      await queryClient.invalidateQueries({ queryKey: ["opportunities"] });
      await queryClient.invalidateQueries({ queryKey: ["match_scores"] });
      setPhase("done"); setProgressMsg("Scan complete \u2014 dashboard updated.");
      onScanComplete({ totalScanned: scanData.totalScanned, newCount: scanData.newCount, savedCount: finalSaved, durationMs: Date.now() - scanStartTime, naicsCodes: scanData.naicsSearched });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Scan failed"); setPhase("error");
    }
  }, [queryClient]);

  const handleClose = () => { setPhase("idle"); setResult(null); setError(null); onClose(); };
  const handleViewInScanner = () => { handleClose(); navigate("/scanner"); };

  useEffect(() => { if (!open) return; document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = ""; }; }, [open]);

  if (!open) return null;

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
                <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg bg-primary/[0.12] ring-1 ring-[rgba(56,189,248,0.2)] shrink-0">
                  <Satellite className="h-4 w-4 text-primary" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-foreground truncate">SAM.gov Opportunity Scanner</h2>
                  <p className="text-[10px] sm:text-[11px] font-mono text-[#475569] truncate">api.sam.gov \u00b7 NAICS 541512, 541519, 541511, 541715</p>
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
                      Scans SAM.gov for new federal opportunities matching TSW Consulting's NAICS codes. Results are saved to your database and appear on the <strong className="text-foreground">Opportunity Scanner</strong> page immediately.
                    </p>
                    <div className="grid grid-cols-2 gap-2 text-[10px] sm:text-[11px] font-mono">
                      <div className="flex items-center gap-2 text-[#475569]"><Database className="h-3 w-3 shrink-0" /> 4 NAICS codes</div>
                      <div className="flex items-center gap-2 text-[#475569]"><Clock className="h-3 w-3 shrink-0" /> Last 30 days</div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[rgba(56,189,248,0.2)] bg-[rgba(56,189,248,0.04)] p-3">
                    <p className="text-[10px] font-mono uppercase tracking-wider text-primary mb-2">Where results go</p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1 rounded-md bg-primary/[0.12] px-1.5 py-0.5 text-primary font-medium ring-1 ring-[rgba(56,189,248,0.2)]">SAM.gov</span>
                      <ArrowRight className="h-3 w-3 text-primary/50" />
                      <span className="inline-flex items-center gap-1 rounded-md bg-[rgba(16,185,129,0.12)] px-1.5 py-0.5 text-[#10B981] font-medium ring-1 ring-[rgba(16,185,129,0.2)]">Scanner</span>
                      <ArrowRight className="h-3 w-3 text-primary/50" />
                      <span className="inline-flex items-center gap-1 rounded-md bg-[rgba(167,139,250,0.12)] px-1.5 py-0.5 text-[#A78BFA] font-medium ring-1 ring-[rgba(167,139,250,0.2)]">AI Match</span>
                    </div>
                  </div>

                  <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}>
                    <Button onClick={runScan} className="w-full gap-2 bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#080C14] font-semibold h-10">
                      <Activity className="h-4 w-4" /> Run Scan Now
                    </Button>
                  </motion.div>
                </>
              )}

              {(phase === "scanning" || phase === "saving") && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Loader2 className="h-5 w-5 animate-spin text-primary shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">{phase === "scanning" ? "Scanning SAM.gov\u2026" : "Saving to database\u2026"}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 break-words">{progressMsg}</p>
                    </div>
                  </div>
                  <div className="h-1.5 rounded-full bg-foreground/[0.04] overflow-hidden">
                    <motion.div className="h-full rounded-full bg-[#38BDF8]"
                      initial={{ width: "0%" }}
                      animate={{ width: phase === "scanning" ? "60%" : "90%" }}
                      transition={{ duration: 2, ease: "easeInOut" }} />
                  </div>
                </div>
              )}

              {phase === "done" && result && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-[#10B981] shrink-0" />
                    <p className="text-sm font-medium text-[#10B981]">Scan Complete</p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 sm:gap-3">
                    {[
                      { val: result.totalScanned, label: "Scanned", color: "#94A3B8" },
                      { val: result.newCount, label: "Found", color: "#38BDF8" },
                      { val: savedCount, label: "Saved", color: "#10B981" },
                    ].map((s) => (
                      <div key={s.label} className="rounded-xl border border-border/50 bg-[rgba(255,255,255,0.02)] p-2.5 sm:p-3 text-center">
                        <p className="text-lg sm:text-xl font-bold font-mono" style={{ color: s.color }}>{s.val}</p>
                        <p className="text-[9px] sm:text-[10px] text-[#475569] uppercase tracking-wider mt-0.5">{s.label}</p>
                      </div>
                    ))}
                  </div>

                  {result.opportunities.length > 0 && (
                    <div className="rounded-xl border border-border/50 bg-[rgba(255,255,255,0.02)] p-3 space-y-2 max-h-36 sm:max-h-48 overflow-y-auto">
                      <p className="text-[10px] font-mono text-[#475569] uppercase tracking-wider">Recent Finds</p>
                      {result.opportunities.slice(0, 5).map((opp, i) => (
                        <div key={i} className="flex items-start gap-2 text-xs">
                          <span className="text-primary font-mono shrink-0 mt-0.5">\u2022</span>
                          <div className="min-w-0">
                            <p className="font-medium text-foreground truncate">{String(opp.title)}</p>
                            <p className="text-[#475569] text-[10px] truncate">{String(opp.department)} \u00b7 {String(opp.naics_code || "\u2014")}</p>
                          </div>
                        </div>
                      ))}
                      {result.opportunities.length > 5 && <p className="text-[10px] text-[#475569]">+{result.opportunities.length - 5} more</p>}
                    </div>
                  )}

                  {result.errors && result.errors.length > 0 && (
                    <div className="rounded-xl border border-[rgba(245,158,11,0.2)] bg-[rgba(245,158,11,0.04)] p-3">
                      <div className="flex items-center gap-2 text-[#F59E0B] text-xs font-medium mb-1"><AlertTriangle className="h-3 w-3 shrink-0" /> Warnings</div>
                      {result.errors.map((e, i) => <p key={i} className="text-[10px] text-muted-foreground break-words">{e}</p>)}
                    </div>
                  )}

                  <div className="rounded-xl border border-[rgba(16,185,129,0.2)] bg-[rgba(16,185,129,0.04)] p-3 space-y-2">
                    <p className="text-[10px] font-mono uppercase tracking-wider text-[#10B981] flex items-center gap-1.5"><CheckCircle2 className="h-3 w-3" /> Data saved to</p>
                    <div className="grid grid-cols-1 gap-1.5 text-xs">
                      {[
                        { dot: "#10B981", label: "Opportunity Scanner", desc: `\u2014 ${savedCount} opportunities available` },
                        { dot: "#38BDF8", label: "Command Center", desc: "\u2014 KPIs & charts updated" },
                        { dot: "#A78BFA", label: "Activity Feed", desc: "\u2014 scan logged" },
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
                    <Button onClick={handleViewInScanner} className="flex-1 h-9 text-sm gap-2 bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#080C14] font-semibold">
                      View in Scanner <ExternalLink className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </motion.div>
              )}

              {phase === "error" && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="h-5 w-5 text-[#EF4444] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#EF4444]">Scan Failed</p>
                      <p className="text-xs text-muted-foreground mt-0.5 break-words">{error}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={runScan} variant="outline" className="flex-1 h-9 text-sm gap-2 border-border/50 text-muted-foreground hover:bg-foreground/[0.04]"><Activity className="h-3.5 w-3.5" /> Retry</Button>
                    <Button onClick={handleClose} variant="outline" className="flex-1 h-9 text-sm border-border/50 text-muted-foreground hover:bg-foreground/[0.04]">Close</Button>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="border-t border-border/50 px-4 sm:px-6 py-2.5 sm:py-3 flex items-center gap-2 text-[10px] font-mono text-[#475569] shrink-0">
              <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${phase === "done" ? "bg-[#10B981]" : phase === "error" ? "bg-[#EF4444]" : "bg-[#38BDF8] animate-pulse"}`} />
              <span className="truncate">
                {phase === "idle" ? "Ready" : phase === "scanning" ? "Querying SAM.gov\u2026" : phase === "saving" ? "Writing to database\u2026" : phase === "done" ? `Completed ${new Date(result?.timestamp ?? "").toLocaleTimeString()}` : "Error"}
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
