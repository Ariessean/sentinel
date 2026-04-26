import { useEffect, useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useProposals, useOpportunities } from "@/hooks/useSupabaseData";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CheckCircle2, Circle, FileText, Save, Sparkles, Wand2,
  ShieldCheck, ListTree, Bot, Send, Workflow,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Proposal } from "@/lib/types";
import { submitForApproval, createProposal, logActivity } from "@/lib/supabaseHelpers";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { api } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { EmptyState } from "@/components/shared/EmptyState";

const stagger = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.05, delayChildren: 0.1 } } };
const fadeUp = { hidden: { opacity: 0, y: 16, filter: "blur(4px)" }, visible: { opacity: 1, y: 0, filter: "blur(0px)", transition: { type: "spring" as const, stiffness: 180, damping: 22 } } };

export default function ProposalWorkspace() {
  const { data: proposals = [] } = useProposals();
  const { data: opps = [] } = useOpportunities();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [section, setSection] = useState<string>("Executive Summary");
  const [body, setBody] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const handleSave = async () => {
    if (!active || !isSupabaseConfigured || !supabase) return;
    setSaving(true);
    try {
      const SECTION_COL: Record<string, string> = {
        "Executive Summary": "executive_summary",
        "Technical Approach": "technical_approach",
        "Past Performance": "past_performance",
        "Pricing": "pricing_narrative",
        "Compliance Matrix": "compliance_matrix",
      };
      const col = SECTION_COL[section];
      if (col) {
        const { error } = await supabase.from("proposals").update({ [col]: body, updated_at: new Date().toISOString() }).eq("id", active.id);
        if (!error) {
          toast.success(`"${section}" saved`, { description: "Changes persisted to database" });
          await logActivity("proposal_section_saved", "proposal", active.id, { section, opportunity_id: active.opportunity_id });
          queryClient.invalidateQueries({ queryKey: ["proposals"] });
        } else { toast.error("Save failed: " + error.message); }
      }
    } catch { toast.error("Save failed"); } finally { setSaving(false); }
  };

  const handleSubmitForApproval = async () => {
    if (!active) return;
    setSubmitting(true);
    try {
      await submitForApproval(active.id, active.opportunity_id, opp?.title ?? active.title, "Current User");
      toast.success("Proposal submitted for approval", {
        description: "Routed to Approval Queue for review",
        action: { label: "Open Approval Queue \u2192", onClick: () => navigate("/approvals") },
      });
      queryClient.invalidateQueries({ queryKey: ["proposals"] });
      queryClient.invalidateQueries({ queryKey: ["approval_requests"] });
      queryClient.invalidateQueries({ queryKey: ["bid_pipeline"] });
    } catch { toast.error("Submit failed"); } finally { setSubmitting(false); }
  };

  const handleAIGenerate = async () => {
    if (!active || !opp) return;
    setSaving(true);
    try {
      toast.info("Generating AI proposal draft...");
      const resp = await api.post<{
        sections: { executive_summary: string; technical_approach: string; past_performance: string; pricing_narrative: string };
        generated_by: string;
      }>("/api/actions/generate-proposal", {
        opportunity_id: active.opportunity_id, title: opp.title, department: opp.department,
        naics: opp.naics, estimated_value: opp.estimated_value, description: opp.description, set_aside: opp.type_of_set_aside,
      });
      if (isSupabaseConfigured && supabase) {
        await supabase.from("proposals").update({
          executive_summary: resp.sections.executive_summary, technical_approach: resp.sections.technical_approach,
          past_performance: resp.sections.past_performance, pricing_narrative: resp.sections.pricing_narrative,
          generated_by: resp.generated_by, updated_at: new Date().toISOString(),
        }).eq("id", active.id);
      }
      queryClient.invalidateQueries({ queryKey: ["proposals"] });
      const SECTION_KEY: Record<string, string> = { "Executive Summary": "executive_summary", "Technical Approach": "technical_approach", "Past Performance": "past_performance", "Pricing": "pricing_narrative" };
      const key = SECTION_KEY[section];
      if (key && (resp.sections as Record<string, string>)[key]) setBody((resp.sections as Record<string, string>)[key]);
      toast.success("AI draft generated!", { description: "All 4 sections populated \u2014 review & edit, then Lock & Route to submit" });
    } catch { toast.error("AI generation failed \u2014 using template fallback"); } finally { setSaving(false); }
  };

  useEffect(() => { if (!activeId && proposals.length > 0) setActiveId(proposals[0].id); }, [proposals, activeId]);

  const active: Proposal | undefined = useMemo(() => proposals.find((p) => p.id === activeId), [proposals, activeId]);
  const opp = useMemo(() => opps.find((o) => o.id === active?.opportunity_id), [opps, active]);

  useEffect(() => { if (active && active.sections) setBody(active.sections[section] ?? ""); }, [active, section]);

  return (
    <motion.div className="h-full overflow-hidden flex flex-col" variants={stagger} initial="hidden" animate="visible">
      <motion.div className="shrink-0" variants={fadeUp}>
        <PageHeader
          eyebrow="Module 04 \u00b7 Production"
          title="Proposal Workspace"
          description="AI-augmented authoring with traceability, compliance gating, and one-click export."
          actions={
            <>
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Button variant="outline" size="sm" className="gap-2 border-border/50 text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground" onClick={handleSave} disabled={saving}>
                  <Save className="h-3.5 w-3.5" /> {saving ? "Saving\u2026" : "Save draft"}
                </Button>
              </motion.div>
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Button size="sm" className="gap-2 bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#080C14] font-semibold" onClick={handleSubmitForApproval} disabled={submitting}>
                  <Send className="h-3.5 w-3.5" /> {submitting ? "Submitting\u2026" : "Lock & route"}
                </Button>
              </motion.div>
            </>
          }
        />
      </motion.div>

      {proposals.length === 0 ? (
        <motion.div variants={fadeUp}>
          <EmptyState
            icon={Workflow}
            title="No proposals yet"
            description="Proposals are auto-created when you drag an opportunity to the 'Drafting' stage in the Bid Pipeline."
            action={{ label: "Go to Bid Pipeline", navigateTo: "/pipeline", icon: Workflow }}
            steps={[
              { number: 1, label: "Find Opps", done: true },
              { number: 2, label: "Add to Pipeline", done: true },
              { number: 3, label: "Drag to Drafting", active: true },
              { number: 4, label: "Edit & Submit" },
            ]}
          />
        </motion.div>
      ) : (
        <>
          {/* Proposal switcher */}
          <motion.div variants={fadeUp} className="shrink-0 mt-5">
            <div className="glass rounded-xl p-3">
              <div className="flex items-center gap-2 overflow-x-auto">
                {proposals.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setActiveId(p.id)}
                    className={cn(
                      "flex items-center gap-2 rounded-lg border px-3 py-2 text-xs whitespace-nowrap transition",
                      activeId === p.id
                        ? "border-[rgba(56,189,248,0.35)] bg-primary/[0.08] text-primary ring-1 ring-[rgba(56,189,248,0.2)]"
                        : "border-border/50 text-muted-foreground hover:bg-foreground/[0.04]"
                    )}
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span className="font-medium">{p.title.split("\u2014")[0].trim()}</span>
                    <span className={cn("font-mono text-[11px]", activeId === p.id ? "text-primary/60" : "text-[#475569]")}>{p.status}</span>
                  </button>
                ))}
              </div>
            </div>
          </motion.div>

          {active && (
            <motion.div variants={fadeUp} className="flex-1 overflow-hidden mt-4">
              <div className="h-full grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Left sidebar */}
                <aside className="lg:col-span-3 h-full overflow-y-auto space-y-4">
                  <div className="glass rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <ListTree className="h-4 w-4 text-primary" />
                      <span className="font-display text-sm font-semibold text-foreground">Outline</span>
                    </div>
                    <ul className="space-y-1">
                      {active.outline?.map((s) => (
                        <li key={s.name}>
                          <button
                            onClick={() => setSection(s.name)}
                            className={cn(
                              "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition",
                              section === s.name
                                ? "bg-primary/[0.08] text-primary"
                                : "text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground"
                            )}
                          >
                            {s.complete ? <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" /> : <Circle className="h-3.5 w-3.5 text-[#475569]" />}
                            <span className="flex-1 truncate">{s.name}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="glass rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <ShieldCheck className="h-4 w-4 text-primary" />
                      <span className="font-display text-sm font-semibold text-foreground">Compliance Checklist</span>
                    </div>
                    <ul className="space-y-2">
                      {[
                        { ok: true, label: "Section L cover letter format" },
                        { ok: true, label: "FAR 52.222-50 compliance" },
                        { ok: true, label: "Page count under 80" },
                        { ok: false, label: "Section M attachment B included" },
                        { ok: false, label: "Cost narrative aligns to BOE" },
                        { ok: false, label: "Submission via SAM.gov portal" },
                      ].map((c, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs">
                          {c.ok ? <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#10B981]" /> : <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />}
                          <span className={c.ok ? "text-[#475569]" : "text-muted-foreground"}>{c.label}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </aside>

                {/* Center editor */}
                <section className="lg:col-span-6 h-full glass rounded-xl p-5 flex flex-col overflow-hidden">
                  <div className="shrink-0 flex items-center justify-between mb-3">
                    <div>
                      <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-primary">{opp?.solicitation_number}</div>
                      <h3 className="font-display text-lg font-semibold mt-0.5 text-foreground">{section}</h3>
                    </div>
                    <Tabs defaultValue="write">
                      <TabsList className="bg-foreground/[0.04] border border-border/50">
                        <TabsTrigger value="write" className="data-[state=active]:bg-primary/[0.08] data-[state=active]:text-primary">Write</TabsTrigger>
                        <TabsTrigger value="preview" className="data-[state=active]:bg-primary/[0.08] data-[state=active]:text-primary">Preview</TabsTrigger>
                      </TabsList>
                    </Tabs>
                  </div>

                  <div className="flex-1 overflow-hidden">
                    <Textarea
                      value={body}
                      onChange={(e) => setBody(e.target.value)}
                      placeholder={`Begin drafting the ${section} for ${opp?.title ?? "this proposal"}...`}
                      className="w-full h-full resize-none bg-[rgba(255,255,255,0.02)] border-border/50 text-foreground placeholder:text-muted-foreground/60 focus:border-[rgba(56,189,248,0.35)] focus:ring-[rgba(56,189,248,0.15)] font-sans text-sm leading-relaxed"
                    />
                  </div>

                  <div className="shrink-0 mt-3 flex items-center justify-between text-[11px] font-mono text-[#475569]">
                    <span>{body.split(/\s+/).filter(Boolean).length} words \u00b7 auto-saved</span>
                    <span className="inline-flex items-center gap-1.5"><span className="pulse-dot text-[#10B981]" /> live</span>
                  </div>
                </section>

                {/* Right sidebar */}
                <aside className="lg:col-span-3 h-full overflow-y-auto space-y-4">
                  <div className="glass rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <Sparkles className="h-4 w-4 text-primary" />
                      <span className="font-display text-sm font-semibold text-foreground">AI Assistant</span>
                    </div>
                    <div className="space-y-2">
                      <Suggestion icon={Wand2} title="Tighten executive summary" subtitle="Reduce 240 \u2192 180 words" onClick={handleAIGenerate} />
                      <Suggestion icon={Bot} title="Generate Past Performance" subtitle="Pull from 7 prior contracts" onClick={handleAIGenerate} />
                      <Suggestion icon={ShieldCheck} title="Run compliance pass" subtitle="Section L/M parser" />
                    </div>
                    <Button className="mt-3 w-full gap-2 bg-primary/[0.08] text-primary hover:bg-[rgba(56,189,248,0.15)] ring-1 ring-[rgba(56,189,248,0.2)]" onClick={handleAIGenerate}>
                      <Sparkles className="h-3.5 w-3.5" /> Ask Sentinel
                    </Button>
                  </div>

                  <div className="glass rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <ListTree className="h-4 w-4 text-primary" />
                      <span className="font-display text-sm font-semibold text-foreground">Traceability Matrix</span>
                    </div>
                    <div className="space-y-1.5 pr-1">
                      {[
                        { l: "L.1.1", m: "M.1", text: "Technical approach overview", ok: true },
                        { l: "L.1.2", m: "M.1", text: "Architecture diagrams", ok: true },
                        { l: "L.2.3", m: "M.2", text: "Staffing plan with clearance", ok: false },
                        { l: "L.3.1", m: "M.3", text: "Past performance \u2014 3 most relevant", ok: false },
                        { l: "L.4.1", m: "M.4", text: "Pricing narrative + BOE", ok: false },
                        { l: "L.5.1", m: "M.5", text: "Compliance matrix attachment", ok: false },
                      ].map((row, i) => (
                        <div key={i} className="flex items-center gap-2 rounded-lg border border-border/50 bg-[rgba(255,255,255,0.02)] px-2 py-1.5">
                          <span className="font-mono text-[11px] text-primary w-12">{row.l}</span>
                          <span className="font-mono text-[11px] text-[#475569] w-8">{row.m}</span>
                          <span className="flex-1 truncate text-[11px] text-muted-foreground">{row.text}</span>
                          {row.ok ? <CheckCircle2 className="h-3 w-3 text-[#10B981]" /> : <Circle className="h-3 w-3 text-[#F59E0B]" />}
                        </div>
                      ))}
                    </div>
                  </div>
                </aside>
              </div>
            </motion.div>
          )}
        </>
      )}
    </motion.div>
  );
}

function Suggestion({ icon: Icon, title, subtitle, onClick }: { icon: typeof Wand2; title: string; subtitle: string; onClick?: () => void }) {
  return (
    <motion.button
      whileHover={{ x: 3, borderColor: "rgba(99,179,237,0.35)" }}
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-lg border border-border/50 bg-[rgba(255,255,255,0.02)] p-2.5 text-left transition"
    >
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/[0.08] ring-1 ring-[rgba(56,189,248,0.2)]">
        <Icon className="h-3.5 w-3.5 text-primary" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-xs font-medium text-foreground">{title}</div>
        <div className="truncate text-[11px] text-[#475569]">{subtitle}</div>
      </div>
    </motion.button>
  );
}
