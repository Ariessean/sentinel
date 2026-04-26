/* eslint-disable @typescript-eslint/no-explicit-any */
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { api } from "@/lib/api";
import {
  mockOpportunities,
  mockMatchScores,
  mockPipeline,
  mockProposals,
  mockAgentRuns,
  mockNotifications,
  mockActivity,
  mockApprovals,
  mockTeam,
  mockIngestion,
} from "@/lib/mockData";
import type {
  Opportunity,
  MatchScore,
  BidPipelineItem,
  Proposal,
  AgentRun,
  Notification,
  ActivityFeedItem,
  ApprovalRequest,
  TeamMember,
  IngestionJob,
  Stage,
} from "@/lib/types";

// ── Mapping functions: Supabase rows → frontend types ──

function mapOpportunity(row: any): Opportunity {
  return {
    id: row.id,
    solicitation_number: row.solicitation_number ?? "",
    title: row.title ?? "",
    department: row.department ?? "",
    sub_agency: row.sub_tier ?? row.sub_agency ?? null,
    sub_tier: row.sub_tier ?? null,
    full_parent_path: row.full_parent_path ?? null,
    estimated_value: Number(row.estimated_value) || 0,
    response_deadline: row.response_deadline ?? "",
    posted_date: row.posted_date ?? undefined,
    type_of_set_aside: row.type_of_set_aside ?? null,
    set_aside_description: row.set_aside_description ?? null,
    naics: row.naics_code ?? row.naics ?? null,
    naics_code: row.naics_code ?? null,
    classification_code: row.classification_code ?? null,
    psc: row.classification_code ?? row.psc ?? null,
    state: row.state ?? null,
    place_of_performance: row.place_of_performance ?? null,
    place_of_performance_detail: row.place_of_performance_detail ?? null,
    description: row.description_text ?? row.description ?? null,
    description_text: row.description_text ?? row.description ?? null,
    contract_type: row.contract_type ?? null,
    notice_type: row.notice_type ?? null,
    sam_link: row.sam_link ?? null,
    archive_date: row.archive_date ?? null,
    active: row.active ?? true,
    ai_score: row.ai_score ?? null,
    contacts: row.contacts ?? [],
    attachments: row.attachments ?? [],
    office_address: row.office_address ?? null,
  };
}

const STAGE_MAP: Record<string, Stage> = {
  qualified: "qualified",
  pursuit: "pursuit",
  proposal_draft: "drafting",
  drafting: "drafting",
  review: "review",
  submitted: "submitted",
  awarded: "awarded",
  lost: "lost",
};

function mapMatchScore(row: any): MatchScore {
  const score = row.score ?? row.score_total ?? 0;
  const explanation = row.explanation_jsonb ?? {};
  return {
    id: row.id,
    opportunity_id: row.opportunity_id,
    score: typeof score === "number" && score <= 1 ? Math.round(score * 100) : Number(score) || 0,
    reasoning: typeof explanation === "object" ? (explanation.summary ?? JSON.stringify(explanation)) : String(explanation ?? ""),
    gap_analysis: row.gap_analysis ?? null,
    risk_flags: row.risk_flags ?? null,
    recommended_action: row.recommended_action ?? null,
    created_at: row.created_at,
  };
}

function mapPipelineItem(row: any): BidPipelineItem {
  return {
    id: row.id,
    opportunity_id: row.opportunity_id,
    stage: STAGE_MAP[row.stage] ?? (row.stage as Stage) ?? "qualified",
    assigned_to: row.assigned_to ?? null,
    readiness: row.readiness ?? null,
    stage_gate_status: row.stage_gate_status ?? row.bid_decision ?? null,
    notes: row.notes ?? null,
    updated_at: row.updated_at,
  };
}

function mapProposal(row: any): Proposal {
  // DB stores sections as individual columns; build sections record
  const sections: Record<string, string> = {};
  if (row.executive_summary) sections["Executive Summary"] = row.executive_summary;
  if (row.technical_approach) sections["Technical Approach"] = row.technical_approach;
  if (row.past_performance) sections["Past Performance"] = row.past_performance;
  if (row.pricing_narrative) sections["Pricing"] = row.pricing_narrative;
  if (row.compliance_matrix) sections["Compliance Matrix"] = row.compliance_matrix;

  // Build an outline from the sections
  const outline = Object.keys(sections).map((name) => ({
    name,
    complete: (sections[name]?.length ?? 0) > 20,
  }));

  return {
    id: row.id,
    opportunity_id: row.opportunity_id,
    title: row.title ?? `Proposal v${row.version_number ?? 1}`,
    status: row.status ?? "draft",
    document_url: row.document_url ?? null,
    outline: row.outline ?? outline,
    sections: row.sections ?? (Object.keys(sections).length > 0 ? sections : undefined),
    updated_at: row.updated_at,
  };
}

function mapAgentRun(row: any): AgentRun {
  const statusMap: Record<string, AgentRun["status"]> = {
    completed: "success",
    success: "success",
    running: "running",
    failed: "failed",
    queued: "queued",
  };
  return {
    id: row.id,
    agent_name: row.agent_name ?? "",
    run_type: row.run_type ?? "",
    status: statusMap[row.status] ?? (row.status as AgentRun["status"]) ?? "queued",
    model_used: row.model_used ?? "unknown",
    tokens_used: Number(row.tokens_used) || 0,
    duration_ms: Number(row.duration_ms) || 0,
    output_summary: row.output_summary ?? (typeof row.output_jsonb === "object" ? JSON.stringify(row.output_jsonb) : row.output_jsonb ?? null),
    created_at: row.created_at ?? new Date().toISOString(),
  };
}

function mapActivityFeed(row: any): ActivityFeedItem {
  const meta = typeof row.metadata === "object" ? row.metadata : {};
  return {
    id: row.id,
    actor: row.actor ?? row.actor_id ?? "System",
    verb: row.verb ?? row.action ?? "",
    target: row.target ?? meta.title ?? row.entity_type ?? "",
    context: row.context ?? (row.entity_type ? `${row.entity_type}` : undefined),
    created_at: row.created_at ?? new Date().toISOString(),
  };
}

function mapIngestionJob(row: any): IngestionJob {
  return {
    id: row.id,
    source: row.source ?? row.job_type ?? "",
    status: row.status === "completed" ? "complete" : (row.status as IngestionJob["status"]) ?? "queued",
    records_processed: Number(row.records_processed ?? row.records_fetched) || 0,
    started_at: row.started_at ?? new Date().toISOString(),
    finished_at: row.finished_at ?? row.completed_at ?? null,
  };
}


function mapNotification(row: any): Notification {
  // Supabase cols: id, created_at, title, message, type, user_id, read, read_at, metadata
  // UI expects:    id, type, title, body, severity, created_at, read
  const severityMap: Record<string, Notification["severity"]> = {
    info: "info",
    success: "success",
    warning: "warning",
    critical: "critical",
    error: "critical",
    scan: "info",
    match: "info",
    pipeline: "success",
    approval: "warning",
  };
  return {
    id: row.id,
    type: row.type ?? "info",
    title: row.title ?? "Notification",
    body: row.body ?? row.message ?? "",
    severity: severityMap[row.type] ?? "info",
    created_at: row.created_at ?? new Date().toISOString(),
    read: row.read ?? false,
  };
}

function mapApproval(row: any): ApprovalRequest {
  // Supabase cols: id, created_at, status, opportunity_id, requested_by, notes, approval_type
  // UI expects:    id, proposal_id, opportunity_id, title, approval_type, required_approver,
  //               priority, ai_risk_score, deadline, status, created_at
  const meta = typeof row.metadata === "object" ? row.metadata : {};
  return {
    id: row.id,
    proposal_id: row.proposal_id ?? null,
    opportunity_id: row.opportunity_id ?? null,
    title: row.title ?? meta.title ?? row.notes ?? `Approval #${row.id?.slice(0, 8)}`,
    approval_type: row.approval_type ?? "proposal",
    required_approver: row.required_approver ?? row.requested_by ?? "Reviewer",
    priority: row.priority ?? "medium",
    ai_risk_score: Number(row.ai_risk_score) || 42,
    deadline: row.deadline ?? row.created_at ?? new Date().toISOString(),
    status: row.status ?? "pending",
    created_at: row.created_at ?? new Date().toISOString(),
  };
}

// ── Generic fetch with mapping ──

async function fetchOrFallback<T>(
  table: string,
  fallback: T[],
  mapFn?: (row: any) => T
): Promise<T[]> {
  if (!isSupabaseConfigured || !supabase) return fallback;
  const { data, error } = await supabase.from(table).select("*").limit(500);
  if (error || !data || data.length === 0) return fallback;
  return mapFn ? data.map(mapFn) : (data as T[]);
}

// ── Hooks ──

export const useOpportunities = () =>
  useQuery({
    queryKey: ["opportunities"],
    queryFn: async (): Promise<Opportunity[]> => {
      // Try backend API first (no RLS issues)
      try {
        const data = await api.get<any[]>("/api/opportunities");
        if (data && data.length > 0) return data.map(mapOpportunity);
      } catch { /* fall through */ }
      // Fallback: try Supabase
      return fetchOrFallback<Opportunity>("opportunities", mockOpportunities, mapOpportunity);
    },
    staleTime: 30_000,
  });

export const useMatchScores = () =>
  useQuery({
    queryKey: ["match_scores"],
    queryFn: () => fetchOrFallback<MatchScore>("match_scores", mockMatchScores, mapMatchScore),
    staleTime: 30_000,
  });

export const usePipeline = () =>
  useQuery({
    queryKey: ["bid_pipeline"],
    queryFn: () => fetchOrFallback<BidPipelineItem>("bid_pipeline", mockPipeline, mapPipelineItem),
    staleTime: 15_000,
  });

export const useUpdatePipelineStage = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, stage }: { id: string; stage: Stage }) => {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.from("bid_pipeline").update({ stage }).eq("id", id);
        if (error) throw error;
      }
      return { id, stage };
    },
    onMutate: async ({ id, stage }) => {
      await qc.cancelQueries({ queryKey: ["bid_pipeline"] });
      const prev = qc.getQueryData<BidPipelineItem[]>(["bid_pipeline"]) ?? [];
      qc.setQueryData<BidPipelineItem[]>(["bid_pipeline"], (old) =>
        (old ?? []).map((b) => (b.id === id ? { ...b, stage, updated_at: new Date().toISOString() } : b))
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(["bid_pipeline"], ctx.prev);
    },
  });
};

export const useProposals = () =>
  useQuery({
    queryKey: ["proposals"],
    queryFn: () => fetchOrFallback<Proposal>("proposals", mockProposals, mapProposal),
  });

export const useAgentRuns = () =>
  useQuery({
    queryKey: ["agent_runs"],
    queryFn: () => fetchOrFallback<AgentRun>("agent_runs", mockAgentRuns, mapAgentRun),
  });

export const useNotifications = () =>
  useQuery({
    queryKey: ["notifications"],
    queryFn: () => fetchOrFallback<Notification>("notifications", mockNotifications, mapNotification),
    staleTime: 15_000,
  });

export const useActivityFeed = () =>
  useQuery({
    queryKey: ["activity_feed"],
    queryFn: () => fetchOrFallback<ActivityFeedItem>("activity_feed", mockActivity, mapActivityFeed),
  });

export const useApprovals = () =>
  useQuery({
    queryKey: ["approval_requests"],
    queryFn: () => fetchOrFallback<ApprovalRequest>("approval_requests", mockApprovals, mapApproval),
    staleTime: 15_000,
  });

export const useTeam = () =>
  useQuery<TeamMember[], Error>({
    queryKey: ["team_members"],
    queryFn: async (): Promise<TeamMember[]> => {
      if (!isSupabaseConfigured || !supabase) {
        // Only use mock data if explicitly enabled via env var
        const useMock = import.meta.env.VITE_USE_MOCK_DATA === "true";
        if (useMock) return mockTeam;
        throw new Error("Supabase not configured and mock data disabled");
      }

      // Try team_members table first
      const { data: teamData, error: teamErr } = await supabase
        .from("team_members")
        .select("*")
        .limit(500);

      if (import.meta.env.DEV) {
        console.log("[TeamAccess] team_members query:", { data: teamData, error: teamErr });
      }

      if (!teamErr && teamData && teamData.length > 0) {
        return teamData as TeamMember[];
      }

      // Fallback: try user_profiles table (where auth creates user records)
      const { data: profileData, error: profileErr } = await supabase
        .from("user_profiles")
        .select("*")
        .limit(500);

      if (import.meta.env.DEV) {
        console.log("[TeamAccess] user_profiles query:", { data: profileData, error: profileErr });
      }

      if (profileErr) {
        throw new Error(profileErr.message);
      }

      if (!profileData || profileData.length === 0) {
        return []; // Genuinely empty — show empty state, NOT mock data
      }

      // Map user_profiles → TeamMember shape
      return profileData.map((p: any) => ({
        id: p.id,
        name: p.full_name || p.email?.split("@")[0] || "Unknown",
        email: p.email || "",
        role: p.role || p.job_title || "member",
        clearance: p.access_level || undefined,
        status: "active" as const,
        avatar_url: p.avatar_url || undefined,
      }));
    },
    staleTime: 15_000,
    retry: 1,
  });

export const useIngestion = () =>
  useQuery({
    queryKey: ["ingestion_jobs"],
    queryFn: () => fetchOrFallback<IngestionJob>("ingestion_jobs", mockIngestion, mapIngestionJob),
  });


// ── Add-to-Pipeline hook (shared by scanner row + drawer) ──

export const useAddToPipeline = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (opp: Opportunity) => {
      if (!isSupabaseConfigured || !supabase) {
        // Mock mode: just return a fake id
        return { id: `mock-${opp.id}`, alreadyExisted: false };
      }

      // Check for duplicate by opportunity_id
      const { data: existing } = await supabase
        .from("bid_pipeline")
        .select("id")
        .eq("opportunity_id", opp.id)
        .limit(1);

      if (existing && existing.length > 0) {
        // Update existing record
        await supabase
          .from("bid_pipeline")
          .update({
            notes: `Updated from scanner on ${new Date().toLocaleDateString()}`,
            updated_at: new Date().toISOString(),
          })
          .eq("id", existing[0].id);
        return { id: existing[0].id, alreadyExisted: true };
      }

      // Insert new record
      const { data, error } = await supabase
        .from("bid_pipeline")
        .insert({
          opportunity_id: opp.id,
          stage: "qualified",
          bid_decision: "pending",
          priority: "medium",
          award_status: "pending",
          notes: `Added from scanner on ${new Date().toLocaleDateString()}`,
        })
        .select("id")
        .single();

      if (error) throw error;
      return { id: data?.id ?? null, alreadyExisted: false };
    },
    onSuccess: (_result, opp) => {
      qc.invalidateQueries({ queryKey: ["bid_pipeline"] });
    },
  });
};
