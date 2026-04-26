export type Stage =
  | "qualified"
  | "pursuit"
  | "drafting"
  | "review"
  | "submitted"
  | "awarded"
  | "lost";

export interface Company {
  id: string;
  name: string;
  cage_code?: string | null;
  uei?: string | null;
  duns?: string | null;
  primary_naics?: string | null;
  cleared_facility?: boolean;
  set_aside_eligible?: string[] | null;
  created_at?: string;
}

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  role: string;
  avatar_url?: string | null;
  company_id?: string | null;
}

export interface SamContact {
  type?: string;
  fullName?: string;
  email?: string;
  phone?: string;
  fax?: string;
  title?: string;
}

export interface SamOfficeAddress {
  city?: string;
  state?: string;
  zipcode?: string;
  countryCode?: string;
}

export interface SamPlaceOfPerformance {
  city?: { code?: string; name?: string };
  state?: { code?: string; name?: string };
  zip?: string;
  country?: { code?: string; name?: string };
}

export interface Opportunity {
  id: string;
  solicitation_number: string;
  title: string;
  department: string;
  sub_tier?: string | null;
  sub_agency?: string | null;
  full_parent_path?: string | null;
  estimated_value: number;
  response_deadline: string;
  posted_date?: string | null;
  type_of_set_aside?: string | null;
  set_aside_description?: string | null;
  naics_code?: string | null;
  naics?: string | null;
  classification_code?: string | null;
  psc?: string | null;
  state?: string | null;
  place_of_performance?: string | null;
  place_of_performance_detail?: SamPlaceOfPerformance | null;
  description?: string | null;
  description_text?: string | null;
  contract_type?: string | null;
  notice_type?: string | null;
  sam_link?: string | null;
  archive_date?: string | null;
  active?: boolean;
  ai_score?: number | null;
  contacts?: SamContact[];
  attachments?: string[];
  office_address?: SamOfficeAddress | null;
}

export interface MatchScore {
  id: string;
  opportunity_id: string;
  score: number;
  reasoning?: string | null;
  gap_analysis?: string | null;
  risk_flags?: string[] | null;
  recommended_action?: string | null;
  created_at?: string;
}

export interface BidPipelineItem {
  id: string;
  opportunity_id: string;
  stage: Stage;
  assigned_to?: string | null;
  readiness?: number;
  stage_gate_status?: string | null;
  notes?: string | null;
  updated_at?: string;
}

export interface Proposal {
  id: string;
  opportunity_id: string;
  title: string;
  status: string;
  document_url?: string | null;
  outline?: { name: string; complete: boolean }[];
  sections?: Record<string, string>;
  updated_at?: string;
}

export interface OpportunityDocument {
  id: string;
  opportunity_id: string;
  name: string;
  storage_path: string;
  bucket?: string;
  size_bytes?: number;
  uploaded_at?: string;
}

export interface AgentRun {
  id: string;
  agent_name: string;
  run_type: string;
  status: "success" | "running" | "failed" | "queued";
  model_used: string;
  tokens_used: number;
  duration_ms: number;
  output_summary?: string | null;
  created_at: string;
}

export interface IngestionJob {
  id: string;
  source: string;
  status: "running" | "complete" | "failed" | "queued";
  records_processed: number;
  started_at: string;
  finished_at?: string | null;
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  body: string;
  severity: "info" | "warning" | "critical" | "success";
  created_at: string;
  read?: boolean;
}

export interface ActivityFeedItem {
  id: string;
  actor: string;
  verb: string;
  target: string;
  context?: string;
  created_at: string;
}

export interface ApprovalRequest {
  id: string;
  proposal_id?: string | null;
  opportunity_id?: string | null;
  title: string;
  approval_type: string;
  required_approver: string;
  priority: "low" | "medium" | "high" | "critical";
  ai_risk_score: number;
  deadline: string;
  status: "pending" | "approved" | "rejected" | "revisions_requested";
  created_at: string;
}

export interface ApprovalDecision {
  id: string;
  request_id: string;
  decision: "approve" | "reject" | "request_revision";
  comment?: string | null;
  decided_by: string;
  decided_at: string;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: string;
  clearance?: string;
  status: "active" | "invited" | "disabled";
  avatar_url?: string;
}
