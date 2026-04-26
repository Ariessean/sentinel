export const AUTOMATION_REGISTRY = [
  {
    slug: "daily-sam-scan",
    name: "Daily SAM.gov Scan",
    description: "Pulls new opportunities from SAM.gov and normalizes data",
    schedule: "0 6 * * *",
    intervalMinutes: 1440,
  },
  {
    slug: "score-opportunities",
    name: "Opportunity AI Scoring",
    description: "Scores unscored opportunities using AI criteria",
    schedule: "0 */4 * * *",
    intervalMinutes: 240,
  },
  {
    slug: "generate-proposal-pipelines",
    name: "Proposal Pipeline Generator",
    description: "Creates pipeline records for high-scoring opportunities",
    schedule: "0 */6 * * *",
    intervalMinutes: 360,
  },
  {
    slug: "notification-digest",
    name: "Notification Digest",
    description: "Sends daily summary of new opps and deadlines",
    schedule: "0 8 * * *",
    intervalMinutes: 1440,
  },
  {
    slug: "deadline-watcher",
    name: "Deadline Watcher",
    description: "Monitors upcoming deadlines and escalates alerts",
    schedule: "0 * * * *",
    intervalMinutes: 60,
  },
  {
    slug: "automation-health-check",
    name: "Automation Health Check",
    description: "Monitors all automation job health and detects failures",
    schedule: "*/15 * * * *",
    intervalMinutes: 15,
  },
  {
    slug: "vendor-intelligence",
    name: "Vendor Intelligence Pipeline",
    description: "Searches SAM.gov + USAspending for teaming vendors on high-scoring opportunities",
    schedule: "0 */8 * * *",
    intervalMinutes: 480,
  },
] as const;

export const AGENT_LOOP_REGISTRY = [
  {
    agentName: "SAMHunterAgent",
    loopType: "scan",
    intervalMinutes: 1440,
    description: "Scans and imports opportunities from SAM.gov",
  },
  {
    agentName: "OpportunityScorerAgent",
    loopType: "score",
    intervalMinutes: 240,
    description: "Scores contracts using AI criteria",
  },
  {
    agentName: "ProposalPrepAgent",
    loopType: "pipeline",
    intervalMinutes: 360,
    description: "Creates pipeline stages and prep tasks",
  },
  {
    agentName: "ComplianceAgent",
    loopType: "compliance",
    intervalMinutes: 720,
    description: "Checks required docs, forms, registrations",
  },
  {
    agentName: "NotificationAgent",
    loopType: "notify",
    intervalMinutes: 60,
    description: "Generates user and system alerts",
  },
  {
    agentName: "FinanceFitAgent",
    loopType: "finance",
    intervalMinutes: 480,
    description: "Flags high-value and realistic contract opportunities",
  },
  {
    agentName: "VendorIntelAgent",
    loopType: "vendor",
    intervalMinutes: 480,
    description: "Finds and ranks teaming vendors using SAM + USAspending data",
  },
] as const;
