/**
 * supabaseHelpers.ts — Centralized Supabase write helpers.
 *
 * Every action in the app (scan, score, pipeline, proposal, approval)
 * calls these helpers so that activity_feed, notifications, and agent_runs
 * are populated automatically. Tables with restrictive RLS gracefully
 * degrade — the write is attempted and failures are silently ignored so
 * the primary action always succeeds.
 */
import { supabase, isSupabaseConfigured } from "@/lib/supabase";

// ── Helpers ──────────────────────────────────────────────────────────────

/** Safe wrapper — attempts a Supabase write; returns success boolean. */
async function safeInsert(table: string, row: Record<string, unknown>): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  try {
    const { error } = await supabase.from(table).insert(row);
    if (error) {
      console.warn(`[supabaseHelpers] ${table} insert failed:`, error.message);
      return false;
    }
    return true;
  } catch (e) {
    console.warn(`[supabaseHelpers] ${table} insert exception:`, e);
    return false;
  }
}

async function safeUpsert(
  table: string,
  row: Record<string, unknown>,
  onConflict?: string
): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  try {
    const opts = onConflict ? { onConflict } : undefined;
    const { error } = await supabase.from(table).upsert(row, opts);
    if (error) {
      console.warn(`[supabaseHelpers] ${table} upsert failed:`, error.message);
      return false;
    }
    return true;
  } catch (e) {
    console.warn(`[supabaseHelpers] ${table} upsert exception:`, e);
    return false;
  }
}

// ── Activity Feed ────────────────────────────────────────────────────────

export async function logActivity(
  action: string,
  entityType: string,
  entityId?: string,
  metadata?: Record<string, unknown>
): Promise<void> {
  await safeInsert("activity_feed", {
    action,
    entity_type: entityType,
    entity_id: entityId ?? null,
    metadata: metadata ?? {},
  });
}

// ── Notifications ────────────────────────────────────────────────────────

export async function createNotification(
  title: string,
  message: string,
  type: string,
  metadata?: Record<string, unknown>
): Promise<void> {
  await safeInsert("notifications", {
    title,
    message,
    type,
    read: false,
    metadata: metadata ?? {},
  });
}

// ── Agent Runs ───────────────────────────────────────────────────────────

export async function logAgentRun(params: {
  agentName: string;
  runType: string;
  opportunityId?: string;
  status: "completed" | "running" | "failed";
  output?: Record<string, unknown>;
  tokensUsed?: number;
  modelUsed?: string;
  durationMs?: number;
}): Promise<void> {
  await safeInsert("agent_runs", {
    agent_name: params.agentName,
    run_type: params.runType,
    opportunity_id: params.opportunityId ?? null,
    status: params.status,
    output_jsonb: params.output ?? null,
    tokens_used: params.tokensUsed ?? 0,
    model_used: params.modelUsed ?? "system",
    duration_ms: params.durationMs ?? 0,
  });
}

// ── Proposals ────────────────────────────────────────────────────────────

export async function createProposal(params: {
  opportunityId: string;
  executiveSummary?: string;
  technicalApproach?: string;
  pastPerformance?: string;
  pricingNarrative?: string;
  generatedBy?: string;
}): Promise<string | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  // Check if proposal already exists for this opportunity
  const { data: existing } = await supabase
    .from("proposals")
    .select("id")
    .eq("opportunity_id", params.opportunityId)
    .limit(1);

  if (existing && existing.length > 0) {
    return existing[0].id;
  }

  const row = {
    opportunity_id: params.opportunityId,
    version_number: 1,
    status: "draft",
    executive_summary: params.executiveSummary ?? "Draft executive summary — click to edit.",
    technical_approach: params.technicalApproach ?? "Technical approach — click to edit.",
    past_performance: params.pastPerformance ?? "Past performance references — click to edit.",
    pricing_narrative: params.pricingNarrative ?? "Pricing narrative — click to edit.",
    generated_by: params.generatedBy ?? "System",
  };

  const { data, error } = await supabase
    .from("proposals")
    .insert(row)
    .select("id")
    .single();

  if (error) {
    console.warn("[supabaseHelpers] proposals insert failed:", error.message);
    // Try upsert as fallback
    const ok = await safeUpsert("proposals", row);
    return ok ? "created" : null;
  }
  return data?.id ?? null;
}

// ── Update Proposal Status ───────────────────────────────────────────────

export async function updateProposalStatus(
  proposalId: string,
  status: string
): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  const { error } = await supabase
    .from("proposals")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", proposalId);
  if (error) {
    console.warn("[supabaseHelpers] proposal status update failed:", error.message);
    return false;
  }
  return true;
}

// ── Approval Requests ────────────────────────────────────────────────────

export async function createApprovalRequest(params: {
  opportunityId: string;
  approvalType: string;
  requestedBy?: string;
  notes?: string;
}): Promise<boolean> {
  return safeInsert("approval_requests", {
    opportunity_id: params.opportunityId,
    approval_type: params.approvalType,
    status: "pending",
    requested_by: params.requestedBy ?? "System",
    notes: params.notes ?? null,
  });
}

export async function decideApproval(
  approvalId: string,
  decision: "approved" | "rejected"
): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  const { error } = await supabase
    .from("approval_requests")
    .update({ status: decision })
    .eq("id", approvalId);
  if (error) {
    console.warn("[supabaseHelpers] approval decision failed:", error.message);
    return false;
  }
  return true;
}

// ── Pipeline Helpers ─────────────────────────────────────────────────────

export async function updatePipelineStage(
  pipelineId: string,
  stage: string
): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  const updateData: Record<string, unknown> = {
    stage,
    updated_at: new Date().toISOString(),
  };
  if (stage === "submitted") {
    updateData.submitted_at = new Date().toISOString();
  }
  const { error } = await supabase
    .from("bid_pipeline")
    .update(updateData)
    .eq("id", pipelineId);
  if (error) {
    console.warn("[supabaseHelpers] pipeline stage update failed:", error.message);
    return false;
  }
  return true;
}

export async function addToPipeline(
  opportunityId: string,
  stage: string = "qualified",
  priority: string = "medium"
): Promise<string | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  // Check if already in pipeline
  const { data: existing } = await supabase
    .from("bid_pipeline")
    .select("id")
    .eq("opportunity_id", opportunityId)
    .limit(1);

  if (existing && existing.length > 0) {
    return existing[0].id;
  }

  const { data, error } = await supabase
    .from("bid_pipeline")
    .insert({
      opportunity_id: opportunityId,
      stage,
      bid_decision: "pending",
      priority,
      award_status: "pending",
    })
    .select("id")
    .single();

  if (error) {
    console.warn("[supabaseHelpers] pipeline insert failed:", error.message);
    return null;
  }
  return data?.id ?? null;
}

// ── Composite Actions (multi-table) ──────────────────────────────────────

/**
 * Full pipeline wiring: when a bid moves to "drafting", auto-create
 * a proposal and log the activity + notification.
 */
export async function onStageChange(
  pipelineId: string,
  opportunityId: string,
  newStage: string,
  oppTitle: string
): Promise<void> {
  // Update the pipeline stage
  await updatePipelineStage(pipelineId, newStage);

  // Log activity
  await logActivity(
    `stage_changed_to_${newStage}`,
    "bid_pipeline",
    pipelineId,
    { opportunity_id: opportunityId, title: oppTitle, new_stage: newStage }
  );

  // Auto-create proposal when entering "drafting"
  if (newStage === "drafting" || newStage === "proposal_draft") {
    const proposalId = await createProposal({ opportunityId });
    if (proposalId) {
      await logActivity("proposal_auto_created", "proposal", proposalId, {
        opportunity_id: opportunityId,
        title: oppTitle,
      });
      await createNotification(
        "Proposal draft created",
        `Auto-generated proposal for "${oppTitle}". Review in Proposal Workspace.`,
        "proposal",
        { opportunity_id: opportunityId }
      );
    }
  }

  // Notify when entering review
  if (newStage === "review") {
    await createNotification(
      "Bid moved to review",
      `"${oppTitle}" is ready for review.`,
      "review",
      { opportunity_id: opportunityId }
    );
  }
}

/**
 * Full pipeline wiring: when a proposal is submitted for approval,
 * create the approval request, update proposal status, and advance pipeline.
 */
export async function submitForApproval(
  proposalId: string,
  opportunityId: string,
  oppTitle: string,
  requestedBy?: string
): Promise<void> {
  // Update proposal status
  await updateProposalStatus(proposalId, "submitted");

  // Create approval request
  await createApprovalRequest({
    opportunityId,
    approvalType: "proposal_review",
    requestedBy,
    notes: `Proposal for "${oppTitle}" ready for review.`,
  });

  // Find pipeline item and move to review
  if (isSupabaseConfigured && supabase) {
    const { data: pipelineItem } = await supabase
      .from("bid_pipeline")
      .select("id")
      .eq("opportunity_id", opportunityId)
      .limit(1);

    if (pipelineItem && pipelineItem.length > 0) {
      await updatePipelineStage(pipelineItem[0].id, "review");
    }
  }

  // Activity + notification
  await logActivity("proposal_submitted_for_review", "proposal", proposalId, {
    opportunity_id: opportunityId,
    title: oppTitle,
  });
  await createNotification(
    "Approval needed",
    `Proposal for "${oppTitle}" has been submitted for review.`,
    "approval",
    { opportunity_id: opportunityId, proposal_id: proposalId }
  );
}

/**
 * Full pipeline wiring: when an approval decision is made,
 * update the approval, advance pipeline, and notify.
 */
export async function handleApprovalDecision(
  approvalId: string,
  decision: "approved" | "rejected",
  opportunityId: string,
  oppTitle: string
): Promise<void> {
  // Update approval
  await decideApproval(approvalId, decision);

  if (decision === "approved") {
    // Find pipeline item and advance to submitted
    if (isSupabaseConfigured && supabase) {
      const { data: pipelineItem } = await supabase
        .from("bid_pipeline")
        .select("id")
        .eq("opportunity_id", opportunityId)
        .limit(1);

      if (pipelineItem && pipelineItem.length > 0) {
        await updatePipelineStage(pipelineItem[0].id, "submitted");
      }

      // Update proposal status
      const { data: proposal } = await supabase
        .from("proposals")
        .select("id")
        .eq("opportunity_id", opportunityId)
        .limit(1);

      if (proposal && proposal.length > 0) {
        await updateProposalStatus(proposal[0].id, "approved");
      }
    }
  }

  // Activity + notification
  await logActivity(
    `approval_${decision}`,
    "approval_request",
    approvalId,
    { opportunity_id: opportunityId, title: oppTitle, decision }
  );
  await createNotification(
    decision === "approved" ? "Proposal approved!" : "Proposal needs revision",
    `"${oppTitle}" has been ${decision}.`,
    "approval",
    { opportunity_id: opportunityId, decision }
  );
}

/**
 * Log a scan completion with all breadcrumbs.
 */
export async function onScanComplete(params: {
  totalScanned: number;
  newCount: number;
  savedCount: number;
  durationMs: number;
  naicsCodes: string[];
}): Promise<void> {
  await logAgentRun({
    agentName: "SAMGovScanner",
    runType: "scan",
    status: "completed",
    output: {
      total_scanned: params.totalScanned,
      new_found: params.newCount,
      saved: params.savedCount,
      naics: params.naicsCodes,
    },
    modelUsed: "sam-gov-api",
    durationMs: params.durationMs,
  });

  await logActivity("scan_completed", "ingestion", undefined, {
    source: "SAM.gov",
    total_scanned: params.totalScanned,
    new_found: params.newCount,
    saved: params.savedCount,
  });

  if (params.newCount > 0) {
    await createNotification(
      `${params.newCount} new opportunities found`,
      `SAM.gov scan complete: ${params.totalScanned} scanned, ${params.savedCount} saved to database.`,
      "scan",
      { total: params.totalScanned, new: params.newCount }
    );
  }
}

/**
 * Log an AI scoring completion with all breadcrumbs.
 */
export async function onAIScoreComplete(params: {
  scored: number;
  model: string;
  tokensUsed: number;
  durationMs: number;
  topScore?: number;
}): Promise<void> {
  await logAgentRun({
    agentName: "FitScorerAgent",
    runType: "ai_score",
    status: "completed",
    output: {
      scored: params.scored,
      model: params.model,
      top_score: params.topScore,
    },
    tokensUsed: params.tokensUsed,
    modelUsed: params.model,
    durationMs: params.durationMs,
  });

  await logActivity("ai_scoring_completed", "match_scores", undefined, {
    scored: params.scored,
    model: params.model,
    top_score: params.topScore,
  });

  await createNotification(
    `${params.scored} opportunities scored`,
    `AI Match complete using ${params.model}. ${params.topScore ? `Top score: ${params.topScore}` : ""}`,
    "match",
    { scored: params.scored, model: params.model }
  );
}

/**
 * Log adding an opportunity to the pipeline.
 */
export async function onAddToPipeline(
  opportunityId: string,
  oppTitle: string,
  pipelineId: string | null
): Promise<void> {
  await logActivity("added_to_pipeline", "bid_pipeline", pipelineId ?? undefined, {
    opportunity_id: opportunityId,
    title: oppTitle,
  });

  await createNotification(
    "New bid added to pipeline",
    `"${oppTitle}" added to the bid pipeline.`,
    "pipeline",
    { opportunity_id: opportunityId }
  );
}
