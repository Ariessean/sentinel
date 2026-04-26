/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetClose,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ExternalLink,
  Copy,
  Check,
  ChevronDown,
  ChevronRight,
  Building2,
  Calendar,
  DollarSign,
  MapPin,
  FileText,
  User,
  Mail,
  Phone,
  Paperclip,
  Download,
  Clock,
  Shield,
  Tag,
  Briefcase,
  Plus,
  Sparkles,
  Globe,
  AlertTriangle,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { Opportunity, MatchScore } from "@/lib/types";
import { api } from "@/lib/api";
import { onAddToPipeline as addToPipelineHelper } from "@/lib/supabaseHelpers";
import { VendorIntelligenceTab } from "@/components/vendors/VendorIntelligenceTab";

interface OpportunityDrawerProps {
  opp: Opportunity | null;
  match?: import("@/lib/types").MatchScore | null;
  onClose: () => void;
  onAddToPipeline?: (opp: Opportunity) => void | (() => void);
  isInPipeline?: boolean;
  isAddingToPipeline?: boolean;
}

// ── Helpers ────────────────────────────────────────────────────────────────
function formatCurrency(val?: number | null): string {
  if (!val || val === 0) return "Not specified";
  if (val >= 1_000_000_000) return `$${(val / 1_000_000_000).toFixed(1)}B`;
  if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) return `$${(val / 1_000).toFixed(0)}K`;
  return `$${val.toLocaleString()}`;
}

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return "(blank)";
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

function formatDateTime(dateStr?: string | null): string {
  if (!dateStr) return "(blank)";
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    });
  } catch {
    return dateStr;
  }
}

function daysUntil(dateStr?: string | null): number | null {
  if (!dateStr) return null;
  try {
    const d = new Date(dateStr);
    const now = new Date();
    return Math.ceil((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  } catch {
    return null;
  }
}

function deadlineBadge(dateStr?: string | null) {
  const days = daysUntil(dateStr);
  if (days === null) return null;
  if (days < 0) return <Badge variant="destructive" className="text-xs">Expired</Badge>;
  if (days <= 3) return <Badge variant="destructive" className="text-xs animate-pulse">{days}d left</Badge>;
  if (days <= 7) return <Badge className="text-xs bg-amber-600 text-white">{days}d left</Badge>;
  if (days <= 14) return <Badge className="text-xs bg-yellow-600 text-white">{days}d left</Badge>;
  return <Badge variant="secondary" className="text-xs">{days}d left</Badge>;
}

function filenameFromUrl(url: string): string {
  try {
    const parts = url.split("/");
    const last = parts[parts.length - 1];
    if (last === "download" && parts.length > 2) {
      // SAM.gov URLs: .../files/{id}/download — use the id
      return `Attachment-${parts[parts.length - 2].slice(0, 8)}.pdf`;
    }
    return decodeURIComponent(last).slice(0, 60) || "Document";
  } catch {
    return "Document";
  }
}

// ── NAICS code descriptions (common codes for this app) ────────────────────
const NAICS_DESC: Record<string, string> = {
  "541512": "Computer Systems Design Services",
  "541519": "Other Computer Related Services",
  "541511": "Custom Computer Programming Services",
  "541715": "Research and Development in the Physical, Engineering, and Life Sciences",
  "518210": "Computing Infrastructure Providers, Data Processing, Web Hosting",
  "541330": "Engineering Services",
  "541611": "Administrative Management and General Management Consulting Services",
  "541613": "Marketing Consulting Services",
  "541690": "Other Scientific and Technical Consulting Services",
  "237310": "Highway, Street, and Bridge Construction",
  "236220": "Commercial and Institutional Building Construction",
  "561210": "Facilities Support Services",
  "561612": "Security Guards and Patrol Services",
};

// ── PSC code descriptions (common) ─────────────────────────────────────────
const PSC_DESC: Record<string, string> = {
  "D302": "IT and Telecom - Systems Development",
  "D306": "IT and Telecom - Systems Analysis",
  "D307": "IT and Telecom - IT Strategy and Architecture",
  "D399": "IT and Telecom - Other",
  "7030": "IT Software",
  "R408": "Program Management/Support Services",
  "R425": "Engineering and Technical Services",
  "Y1LZ": "Construction of Parking Facilities",
};

// ── Collapsible section ────────────────────────────────────────────────────
function Section({
  title,
  icon: Icon,
  defaultOpen = true,
  children,
  isEmpty,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  defaultOpen?: boolean;
  children: React.ReactNode;
  isEmpty?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-border/50 last:border-b-0">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 w-full py-3 px-1 text-left hover:bg-muted/30 transition-colors"
      >
        <Icon className="h-4 w-4 text-primary shrink-0" />
        <span className="font-semibold text-sm flex-1">{title}</span>
        {isEmpty && (
          <span className="text-xs text-muted-foreground mr-1">No data</span>
        )}
        {open ? (
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
        )}
      </button>
      {open && <div className="pb-4 px-1">{children}</div>}
    </div>
  );
}

// ── Detail row ─────────────────────────────────────────────────────────────
function DetailRow({
  label,
  value,
  bold = false,
}: {
  label: string;
  value: React.ReactNode;
  bold?: boolean;
}) {
  return (
    <div className="grid grid-cols-[140px_1fr] gap-2 py-1.5 text-sm items-start">
      <span className="text-muted-foreground text-xs">{label}</span>
      <span className={bold ? "font-semibold" : ""}>{value || "(blank)"}</span>
    </div>
  );
}

// ── Main drawer component ──────────────────────────────────────────────────
type DrawerTab = "details" | "vendors";

export function OpportunityDrawer({
  opp,
  match,
  onClose,
  onAddToPipeline,
  isInPipeline = false,
  isAddingToPipeline = false,
}: OpportunityDrawerProps) {
  const [copied, setCopied] = useState(false);
  const [descLoading, setDescLoading] = useState(false);
  const [descText, setDescText] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<DrawerTab>("details");

  const isOpen = !!opp;

  // Fetch description from SAM.gov URL when it's a URL, not inline text
  useEffect(() => {
    if (!opp) return;
    setDescText(null);
    const desc = opp.description_text || opp.description;
    if (desc && desc.startsWith("http")) {
      setDescLoading(true);
      api
        .get(`/api/actions/description?url=${encodeURIComponent(desc)}`)
        .then((res: any) => {
          if (res?.description) setDescText(res.description);
          else setDescText(null);
        })
        .catch(() => setDescText(null))
        .finally(() => setDescLoading(false));
    } else if (desc) {
      setDescText(desc);
    }
  }, [opp?.id]);

  if (!opp) return null;

  const solNum = opp.solicitation_number || "";
  const contacts = opp.contacts || [];
  const attachments = opp.attachments || [];
  const officeAddr = opp.office_address;
  const naicsCode = opp.naics_code || opp.naics || "";
  const pscCode = opp.classification_code || opp.psc || "";
  const naicsDesc = NAICS_DESC[naicsCode] || "";
  const pscDesc = PSC_DESC[pscCode] || "";
  const setAsideDesc = opp.set_aside_description || opp.type_of_set_aside || null;
  const pop = opp.place_of_performance_detail;
  const parentParts = opp.full_parent_path?.split(".") || [];
  const department = parentParts[0] || opp.department;
  const subTier = parentParts[1] || opp.sub_tier || null;
  const office = parentParts[2] || null;

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopied(false), 2000);
  };

  const primaryContact = contacts.find((c: any) => c.type === "primary");
  const altContact = contacts.find(
    (c: any) => c.type === "secondary" || c.type === "alternative"
  );

  return (
    <Sheet open={isOpen} onOpenChange={(v) => { if (!v) onClose(); }}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-lg md:max-w-xl overflow-y-auto p-0 [&>button]:hidden"
      >
        {/* ── Sticky Header ──────────────────────────────────────────── */}
        <div className="sticky top-0 z-10 bg-background border-b p-4 pb-3">
          <SheetHeader className="mb-0">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <SheetTitle className="text-base font-bold leading-snug line-clamp-2">
                  {opp.title}
                </SheetTitle>
                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                  {opp.active !== false && (
                    <Badge className="bg-emerald-600 text-white text-xs px-1.5 py-0">
                      ● Active
                    </Badge>
                  )}
                  {opp.notice_type && (
                    <Badge variant="outline" className="text-xs">
                      {opp.notice_type}
                    </Badge>
                  )}
                  {(opp.ai_score != null || match) && (() => {
                    const score = match ? Math.round(match.score * 100) : opp.ai_score ?? 0;
                    return (
                      <Badge
                        variant="secondary"
                        className={`text-xs ${
                          score >= 75
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200"
                            : score >= 50
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200"
                            : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                        }`}
                      >
                        AI: {score}%
                      </Badge>
                    );
                  })()}
                </div>
              </div>
              <SheetClose asChild>
                <button
                  onClick={onClose}
                  className="shrink-0 flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-muted-foreground hover:bg-accent hover:text-foreground transition-colors shadow-sm"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </SheetClose>
            </div>
          </SheetHeader>
          {/* Quick solicitation # + SAM link */}
          <div className="flex items-center gap-2 mt-2">
            {solNum && (
              <button
                onClick={() => copyToClipboard(solNum)}
                className="flex items-center gap-1 text-xs font-mono text-primary hover:underline"
              >
                {copied ? (
                  <Check className="h-3 w-3" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                {solNum}
              </button>
            )}
            {opp.sam_link && (
              <a
                href={opp.sam_link}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-xs text-blue-500 hover:underline ml-auto"
              >
                <Globe className="h-3 w-3" />
                View on SAM.gov
              </a>
            )}
          </div>
        </div>

        {/* ── Tab bar ─────────────────────────────────────────────────── */}
        <div className="border-b border-border bg-background px-4">
          <div className="flex gap-0">
            <button
              onClick={() => setActiveTab("details")}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                activeTab === "details"
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              Details
            </button>
            <button
              onClick={() => setActiveTab("vendors")}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                activeTab === "vendors"
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              Vendor Intelligence
            </button>
          </div>
        </div>

        {/* ── Vendor Intelligence tab ──────────────────────────────────── */}
        {activeTab === "vendors" && (
          <div className="px-4 py-4">
            <VendorIntelligenceTab
              opportunityId={opp.id}
              naicsCode={opp.naics_code ?? opp.naics ?? null}
              state={opp.state ?? null}
              setAsideType={opp.type_of_set_aside ?? opp.set_aside_description ?? null}
              opportunityTitle={opp.title}
            />
          </div>
        )}

        {/* ── Content sections ────────────────────────────────────────── */}
        {activeTab === "details" && <div className="px-4 py-2">
          {/* ═══ 1. SOLICITATION DETAILS ═══ */}
          <Section title="Solicitation Details" icon={FileText}>
            <div className="space-y-0 divide-y divide-border/30">
              <DetailRow label="Notice ID" value={solNum} bold />
              <DetailRow
                label="Related Notice"
                value="(blank)"
              />
              <DetailRow
                label="Contract Opp Type"
                value={<span className="font-medium">{opp.notice_type || "(blank)"}</span>}
              />
              <DetailRow
                label="Inactive Dates"
                value={
                  opp.archive_date ? (
                    <span className="font-medium">{formatDate(opp.archive_date)}</span>
                  ) : (
                    "(blank)"
                  )
                }
              />
              <DetailRow
                label="Date Offers Due"
                value={
                  opp.response_deadline ? (
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium">
                        {formatDateTime(opp.response_deadline)}
                      </span>
                      {deadlineBadge(opp.response_deadline)}
                    </div>
                  ) : (
                    "(blank)"
                  )
                }
              />
              <DetailRow
                label="Published Date"
                value={
                  <span className="font-medium">
                    {opp.posted_date ? formatDate(opp.posted_date) : "(blank)"}
                  </span>
                }
              />
              <div className="pt-3 mt-2 border-t border-border/50">
                <div className="bg-muted/40 rounded-lg p-3 space-y-1.5">
                  <div className="flex items-start gap-2">
                    <span className="text-xs text-muted-foreground min-w-[110px]">Department</span>
                    <span className="text-sm font-semibold">{department}</span>
                  </div>
                  {subTier && (
                    <div className="flex items-start gap-2">
                      <span className="text-xs text-muted-foreground min-w-[110px]">Sub-tier</span>
                      <span className="text-sm font-semibold">{subTier}</span>
                    </div>
                  )}
                  {office && (
                    <div className="flex items-start gap-2">
                      <span className="text-xs text-muted-foreground min-w-[110px]">Office</span>
                      <span className="text-sm font-semibold">{office}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </Section>

          {/* ═══ 2. CLASSIFICATION ═══ */}
          <Section title="Classification" icon={Tag}>
            <div className="space-y-0 divide-y divide-border/30">
              <DetailRow
                label="Set-Aside"
                value={
                  setAsideDesc ? (
                    <Badge variant="outline" className="text-xs font-medium">
                      <Shield className="h-3 w-3 mr-1" />
                      {setAsideDesc}
                    </Badge>
                  ) : (
                    "None"
                  )
                }
              />
              <DetailRow
                label="PSC Code"
                value={
                  pscCode ? (
                    <span className="font-medium">
                      {pscCode}
                      {pscDesc && (
                        <span className="text-muted-foreground font-normal">
                          {" "}— {pscDesc}
                        </span>
                      )}
                    </span>
                  ) : (
                    "(blank)"
                  )
                }
              />
              <DetailRow
                label="NAICS Code"
                value={
                  naicsCode ? (
                    <span className="font-medium">
                      {naicsCode}
                      {naicsDesc && (
                        <span className="text-muted-foreground font-normal">
                          {" "}— {naicsDesc}
                        </span>
                      )}
                    </span>
                  ) : (
                    "(blank)"
                  )
                }
              />
              <DetailRow
                label="Ceiling"
                value={
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(opp.estimated_value)}
                  </span>
                }
              />
              <DetailRow
                label="Place of Performance"
                value={
                  pop ? (
                    <div className="flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-muted-foreground shrink-0" />
                      <span>
                        {[pop.city?.name, pop.state?.name, pop.zip]
                          .filter(Boolean)
                          .join(", ")}
                        {pop.country?.name && pop.country.code !== "USA"
                          ? `, ${pop.country.name}`
                          : ""}
                      </span>
                    </div>
                  ) : opp.place_of_performance ? (
                    <div className="flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-muted-foreground shrink-0" />
                      <span>{opp.place_of_performance}</span>
                    </div>
                  ) : (
                    "(blank)"
                  )
                }
              />
            </div>
          </Section>

          {/* ═══ 2b. AI MATCH ANALYSIS (if scored) ═══ */}
          {match && (
            <Section title="AI Match Analysis" icon={Sparkles} defaultOpen={true}>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className={`text-2xl font-bold ${
                    match.score >= 0.75 ? "text-emerald-600" :
                    match.score >= 0.5 ? "text-amber-600" : "text-red-600"
                  }`}>
                    {Math.round(match.score * 100)}%
                  </div>
                  <div className="text-sm">
                    <p className="font-medium">
                      {match.recommended_action === "pursue" ? "Recommended: Pursue" :
                       match.recommended_action === "watch" ? "Recommended: Watch" : "Recommended: Skip"}
                    </p>
                    {match.reasoning && (
                      <p className="text-muted-foreground text-xs mt-0.5">{match.reasoning}</p>
                    )}
                  </div>
                </div>
                {match.gap_analysis && (
                  <div className="text-xs bg-amber-50 dark:bg-amber-950/30 rounded-lg p-2.5 border border-amber-200 dark:border-amber-800">
                    <p className="font-semibold text-amber-800 dark:text-amber-300 mb-0.5">
                      <AlertTriangle className="h-3 w-3 inline mr-1" />
                      Gap Analysis
                    </p>
                    <p className="text-amber-700 dark:text-amber-400">{match.gap_analysis}</p>
                  </div>
                )}
                {match.risk_flags && match.risk_flags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {match.risk_flags.map((flag, i) => (
                      <Badge key={i} variant="outline" className="text-xs text-red-600 border-red-300">
                        {flag}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </Section>
          )}

          {/* ═══ 3. DESCRIPTION ═══ */}
          <Section
            title="Description"
            icon={Briefcase}
            isEmpty={!descText && !descLoading}
          >
            {descLoading ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                <div className="h-4 w-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                Loading description from SAM.gov…
              </div>
            ) : descText ? (
              <div
                className="text-sm leading-relaxed whitespace-pre-wrap max-h-[400px] overflow-y-auto pr-1 text-foreground/90"
                dangerouslySetInnerHTML={{
                  __html: descText
                    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
                    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ""),
                }}
              />
            ) : (
              <div className="text-sm text-muted-foreground py-2">
                No description available.
                {opp.sam_link && (
                  <a
                    href={opp.sam_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-500 hover:underline ml-1"
                  >
                    View on SAM.gov →
                  </a>
                )}
              </div>
            )}
          </Section>

          {/* ═══ 4. CONTACT INFORMATION ═══ */}
          <Section
            title="Contact Information"
            icon={User}
            isEmpty={contacts.length === 0 && !officeAddr}
          >
            {primaryContact && (
              <div className="mb-3">
                <p className="text-xs font-semibold text-muted-foreground mb-1.5">
                  Primary Point of Contact
                </p>
                <div className="bg-muted/40 rounded-lg p-3 space-y-2">
                  <p className="font-semibold text-sm">
                    {primaryContact.fullName || "(blank)"}
                  </p>
                  {primaryContact.title && (
                    <p className="text-xs text-muted-foreground">
                      {primaryContact.title}
                    </p>
                  )}
                  <div className="flex items-center gap-4 flex-wrap text-xs">
                    <div className="flex items-center gap-1.5">
                      <Mail className="h-3 w-3 text-muted-foreground" />
                      {primaryContact.email ? (
                        <a
                          href={`mailto:${primaryContact.email}`}
                          className="text-blue-500 hover:underline"
                        >
                          {primaryContact.email}
                        </a>
                      ) : (
                        <span className="text-muted-foreground">(blank)</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Phone className="h-3 w-3 text-muted-foreground" />
                      <span>
                        {primaryContact.phone || "(blank)"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {altContact && (
              <div className="mb-3">
                <p className="text-xs font-semibold text-muted-foreground mb-1.5">
                  Alternative Point of Contact
                </p>
                <div className="bg-muted/40 rounded-lg p-3 space-y-2">
                  <p className="font-semibold text-sm">
                    {altContact.fullName || "(blank)"}
                  </p>
                  {altContact.title && (
                    <p className="text-xs text-muted-foreground">
                      {altContact.title}
                    </p>
                  )}
                  <div className="flex items-center gap-4 flex-wrap text-xs">
                    <div className="flex items-center gap-1.5">
                      <Mail className="h-3 w-3 text-muted-foreground" />
                      {altContact.email ? (
                        <a
                          href={`mailto:${altContact.email}`}
                          className="text-blue-500 hover:underline"
                        >
                          {altContact.email}
                        </a>
                      ) : (
                        <span className="text-muted-foreground">(blank)</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Phone className="h-3 w-3 text-muted-foreground" />
                      <span>
                        {altContact.phone || "(blank)"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {contacts.length === 0 && (
              <p className="text-sm text-muted-foreground py-1">
                No contact information available.
              </p>
            )}

            {officeAddr && (
              <div className="mt-2">
                <p className="text-xs font-semibold text-muted-foreground mb-1.5">
                  Contracting Office Address
                </p>
                <div className="text-sm flex items-start gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
                  <span>
                    {[
                      officeAddr.city,
                      officeAddr.state,
                      officeAddr.zipcode,
                      officeAddr.countryCode,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </span>
                </div>
              </div>
            )}
          </Section>

          {/* ═══ 5. ATTACHMENTS / LINKS ═══ */}
          <Section
            title="Attachments / Links"
            icon={Paperclip}
            isEmpty={attachments.length === 0}
          >
            {attachments.length > 0 ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-muted-foreground">
                    {attachments.length} document{attachments.length !== 1 ? "s" : ""}
                  </span>
                </div>
                {attachments.map((url: string, i: number) => (
                  <a
                    key={i}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-muted/50 transition-colors group text-sm"
                  >
                    <div className="h-8 w-8 rounded bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center shrink-0">
                      <FileText className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    </div>
                    <span className="flex-1 text-blue-600 dark:text-blue-400 group-hover:underline truncate text-xs">
                      {filenameFromUrl(url)}
                    </span>
                    <Download className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                  </a>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-1">
                No attachments available.
                {opp.sam_link && (
                  <a
                    href={opp.sam_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-500 hover:underline ml-1"
                  >
                    Check SAM.gov →
                  </a>
                )}
              </p>
            )}
          </Section>
        </div>}

        {/* ── Sticky Footer ──────────────────────────────────────────── */}
        <div className="sticky bottom-0 bg-background border-t p-3 flex gap-2">
          <Button
            className={`flex-1 ${isInPipeline ? "bg-emerald-600 hover:bg-emerald-600 cursor-default" : ""}`}
            disabled={isInPipeline || isAddingToPipeline}
            onClick={() => {
              if (onAddToPipeline) {
                if (typeof onAddToPipeline === "function") {
                  (onAddToPipeline as any)(opp);
                }
              } else {
                addToPipelineHelper(opp.id, opp.title, "new");
              }
            }}
          >
            {isAddingToPipeline ? (
              <><span className="h-4 w-4 mr-1.5 animate-spin rounded-full border-2 border-current border-t-transparent inline-block" /> Adding...</>
            ) : isInPipeline ? (
              <><Check className="h-4 w-4 mr-1.5" /> In Pipeline</>
            ) : (
              <><Plus className="h-4 w-4 mr-1.5" /> Add to Pipeline</>
            )}
          </Button>
          {opp.sam_link && (
            <Button
              variant="outline"
              className="flex-1"
              asChild
            >
              <a href={opp.sam_link} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-4 w-4 mr-1.5" />
                SAM.gov
              </a>
            </Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
