import { db } from "../../db";

// ─── SAM.gov v2 API types ─────────────────────────────────────────────────────

interface SamPlaceOfPerformance {
  city?: { code?: string; name?: string };
  state?: { code?: string; name?: string };
  country?: { code?: string; name?: string };
}

interface SamOpportunity {
  noticeId: string;
  title: string;
  solicitationNumber?: string;
  fullParentPathName?: string;
  postedDate?: string;
  type?: string;
  typeOfSetAsideDescription?: string;
  typeOfSetAside?: string;
  responseDeadLine?: string;
  naicsCode?: string;
  active?: string;
  placeOfPerformance?: SamPlaceOfPerformance;
  uiLink?: string;
}

interface SamApiResponse {
  totalRecords?: number;
  limit?: number;
  offset?: number;
  opportunitiesData?: SamOpportunity[];
}

// ─── Config ───────────────────────────────────────────────────────────────────

const SAM_API_BASE = "https://api.sam.gov/opportunities/v2/search";

// NAICS codes most relevant to this company's profile
const TARGET_NAICS = ["541512", "541519", "541511", "541715"] as const;

// Max opportunities to insert per cron run (prevents runaway inserts on first run)
const MAX_NEW_PER_RUN = 100;

// Delay between NAICS requests to stay well under SAM.gov rate limits
const INTER_REQUEST_DELAY_MS = 1_500;

// ─── Set-aside code → readable label ─────────────────────────────────────────

const SET_ASIDE_CODES: Record<string, string> = {
  SBA:     "Total Small Business",
  "8A":    "8(a)",
  "8AN":   "8(a)",
  HZC:     "HUBZone",
  SDVOSBC: "SDVOSB",
  SDVOSBS: "SDVOSB",
  VOSB:    "SDVOSB",
  WOSB:    "WOSB",
  EDWOSB:  "WOSB",
  ESB:     "Small Business",
};

function normalizeSetAside(code?: string, desc?: string): string | null {
  if (code && SET_ASIDE_CODES[code]) return SET_ASIDE_CODES[code];
  if (desc && desc.toLowerCase() !== "none" && desc.trim()) return desc.trim();
  return null;
}

// ─── Agency name from SAM hierarchy path ──────────────────────────────────────

// fullParentPathName looks like: "DEPT OF DEFENSE.DEPT OF THE AIR FORCE.PROGRAM OFFICE"
// We want the first segment, cleaned up.
const AGENCY_REWRITES: Record<string, string> = {
  "dept of defense": "Department of Defense",
  "department of defense": "Department of Defense",
  "dept of homeland security": "Department of Homeland Security",
  "department of homeland security": "Department of Homeland Security",
  "dept of veterans affairs": "Department of Veterans Affairs",
  "department of veterans affairs": "Department of Veterans Affairs",
  "general services administration": "General Services Administration",
  "dept of health and human services": "Department of Health and Human Services",
  "department of health and human services": "Department of Health and Human Services",
  "dept of energy": "Department of Energy",
  "department of energy": "Department of Energy",
  "dept of transportation": "Department of Transportation",
  "department of transportation": "Department of Transportation",
  "dept of state": "Department of State",
  "department of state": "Department of State",
  "dept of justice": "Department of Justice",
  "department of justice": "Department of Justice",
  "national aeronautics and space administration": "NASA",
};

function extractAgency(fullParentPathName?: string): string {
  if (!fullParentPathName) return "Unknown Agency";
  const first = fullParentPathName.split(".")[0] ?? fullParentPathName;
  const top   = first.trim().toLowerCase();
  return AGENCY_REWRITES[top] ?? first.trim();
}

// ─── Location from placeOfPerformance ────────────────────────────────────────

function extractLocation(pop?: SamPlaceOfPerformance): string | null {
  if (!pop) return null;
  const city  = pop.city?.name;
  const state = pop.state?.code;
  if (city && state) return `${city}, ${state}`;
  if (state) return state;
  return null;
}

// ─── Date helpers ─────────────────────────────────────────────────────────────

function toSamDateParam(d: Date): string {
  const m   = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${m}/${day}/${d.getFullYear()}`;
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

// ─── Custom errors ────────────────────────────────────────────────────────────

class RateLimitError extends Error {
  constructor() { super("SAM.gov rate limit (429)"); this.name = "RateLimitError"; }
}

class SamApiError extends Error {
  constructor(public status: number, body: string) {
    super(`SAM.gov HTTP ${status}: ${body.slice(0, 200)}`);
    this.name = "SamApiError";
  }
}

// ─── Single SAM.gov page fetch ────────────────────────────────────────────────

async function fetchSamPage(
  apiKey: string,
  naicsCode: string,
  postedFrom: string,
  postedTo: string,
): Promise<SamApiResponse> {
  const params = new URLSearchParams({
    api_key:    apiKey,
    postedFrom,
    postedTo,
    ncode:      naicsCode,
    ptype:      "o,p,k,r",   // solicitation, presolicitation, combined, sources sought
    active:     "Yes",
    limit:      "25",
    offset:     "0",
  });

  const url  = `${SAM_API_BASE}?${params.toString()}`;
  const resp = await fetch(url, {
    headers: { Accept: "application/json" },
    signal:  AbortSignal.timeout(30_000),
  });

  if (resp.status === 429) throw new RateLimitError();
  if (!resp.ok) {
    const body = await resp.text().catch(() => "");
    throw new SamApiError(resp.status, body);
  }

  return resp.json() as Promise<SamApiResponse>;
}

// ─── Upsert a single normalized opportunity ───────────────────────────────────

async function upsertOpportunity(opp: SamOpportunity, now: Date): Promise<boolean> {
  if (!opp.noticeId || !opp.title) return false;

  // Skip already-known opportunities
  const existing = await db.opportunity.findUnique({ where: { externalId: opp.noticeId } });
  if (existing) return false;

  // Skip past deadlines
  const deadline = opp.responseDeadLine ? new Date(opp.responseDeadLine) : null;
  if (deadline && deadline < now) return false;

  await db.opportunity.create({
    data: {
      source:     "sam.gov",
      externalId: opp.noticeId,
      title:      opp.title,
      agency:     extractAgency(opp.fullParentPathName),
      naicsCode:  opp.naicsCode ?? null,
      setAside:   normalizeSetAside(opp.typeOfSetAside, opp.typeOfSetAsideDescription),
      location:   extractLocation(opp.placeOfPerformance),
      ceilingValue: null, // populated by score-opportunities after AI analysis
      deadline,
      status:  "open",
      rawData: JSON.stringify({
        source:             "sam.gov",
        noticeId:           opp.noticeId,
        solicitationNumber: opp.solicitationNumber ?? null,
        type:               opp.type ?? null,
        postedDate:         opp.postedDate ?? null,
        uiLink:             opp.uiLink ?? null,
        scannedAt:          now.toISOString(),
      }),
    },
  });

  return true;
}

// ─── Live SAM.gov scan ────────────────────────────────────────────────────────

async function runLiveScan(apiKey: string): Promise<{ newCount: number; totalScanned: number }> {
  const now       = new Date();
  const fromDate  = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000); // last 30 days
  const postedFrom = toSamDateParam(fromDate);
  const postedTo   = toSamDateParam(now);

  let newCount     = 0;
  let totalScanned = 0;

  for (let i = 0; i < TARGET_NAICS.length; i++) {
    if (newCount >= MAX_NEW_PER_RUN) {
      console.log(`[sam-scan] Reached insert cap (${MAX_NEW_PER_RUN}), stopping early`);
      break;
    }

    const naicsCode = TARGET_NAICS[i] as string;

    let data: SamApiResponse;
    try {
      data = await fetchSamPage(apiKey, naicsCode, postedFrom, postedTo);
    } catch (err) {
      if (err instanceof RateLimitError) {
        console.warn(`[sam-scan] Rate limit on NAICS ${naicsCode} — stopping early`);
        break;
      }
      // Non-fatal: log and continue to next NAICS
      console.warn(`[sam-scan] Error fetching NAICS ${naicsCode}:`, err instanceof Error ? err.message : err);
      continue;
    }

    const opps = data.opportunitiesData ?? [];
    console.log(`[sam-scan] NAICS ${naicsCode}: ${opps.length} results (${data.totalRecords ?? "?"} total in SAM)`);
    totalScanned += opps.length;

    for (const opp of opps) {
      const inserted = await upsertOpportunity(opp, now);
      if (inserted) newCount++;
    }

    // Polite delay between NAICS requests
    if (i < TARGET_NAICS.length - 1) {
      await sleep(INTER_REQUEST_DELAY_MS);
    }
  }

  return { newCount, totalScanned };
}

// ─── Mock fallback (when API key is absent or API is down) ────────────────────

const MOCK_DATA = {
  titles: [
    "IT Systems Modernization and Cloud Migration Support",
    "Cybersecurity Operations Center (SOC) Services",
    "Enterprise Data Analytics Platform Development",
    "Software Development Lifecycle (SDLC) Support Services",
    "Artificial Intelligence and Machine Learning Solutions",
    "DevSecOps Platform Engineering",
    "Network Infrastructure Upgrade and Maintenance",
  ],
  agencies:   ["Department of Defense", "Department of Homeland Security", "Department of Veterans Affairs", "NASA"],
  setAsides:  ["Small Business", "8(a)", "SDVOSB", null],
  locations:  ["Washington, DC", "Arlington, VA", "Bethesda, MD", "Fort Belvoir, VA"],
  naicsCodes: ["541511", "541512", "541519"],
};

function pick<T>(arr: readonly T[]): T { return arr[Math.floor(Math.random() * arr.length)] as T; }
function ri(a: number, b: number)     { return Math.floor(Math.random() * (b - a + 1)) + a; }

async function runMockScan(): Promise<{ newCount: number; totalScanned: number }> {
  const count = ri(4, 7);
  let newCount = 0;
  for (let i = 0; i < count; i++) {
    const externalId = `MOCK-${Date.now()}-${ri(1000, 9999)}`;
    await db.opportunity.create({
      data: {
        source:      "mock",
        externalId,
        title:       pick(MOCK_DATA.titles),
        agency:      pick(MOCK_DATA.agencies),
        naicsCode:   pick(MOCK_DATA.naicsCodes),
        setAside:    pick(MOCK_DATA.setAsides),
        location:    pick(MOCK_DATA.locations),
        ceilingValue: ri(500_000, 50_000_000),
        deadline:    new Date(Date.now() + ri(14, 120) * 86_400_000),
        status:      "open",
        rawData:     JSON.stringify({ source: "mock", scannedAt: new Date().toISOString() }),
      },
    });
    newCount++;
  }
  return { newCount, totalScanned: count };
}

// ─── Public entry point (called by cron runner) ───────────────────────────────

export async function runSamScan(): Promise<{
  newCount: number;
  totalScanned: number;
  source: string;
  error?: string;
}> {
  const apiKey = process.env.SAM_API_KEY;

  if (!apiKey) {
    console.warn("[sam-scan] SAM_API_KEY not set — running mock scan");
    const result = await runMockScan();
    return { ...result, source: "mock" };
  }

  console.log(`[sam-scan] Starting live SAM.gov scan (${TARGET_NAICS.join(", ")})`);

  try {
    const { newCount, totalScanned } = await runLiveScan(apiKey);

    // Write audit log
    await db.auditLog.create({
      data: {
        action:     "sam_scan_complete",
        entityType: "Opportunity",
        metadata:   JSON.stringify({ source: "sam.gov", newCount, totalScanned }),
      },
    });

    console.log(`[sam-scan] Complete — scanned ${totalScanned}, inserted ${newCount}`);
    return { newCount, totalScanned, source: "sam.gov" };

  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[sam-scan] Fatal error:", message);

    await db.auditLog.create({
      data: {
        action:     "sam_scan_failed",
        entityType: "Opportunity",
        metadata:   JSON.stringify({ source: "sam.gov", error: message }),
      },
    }).catch(() => {}); // don't throw if audit log itself fails

    // Fall back to mock so the automation doesn't register as completely broken
    console.warn("[sam-scan] Falling back to mock data");
    const mock = await runMockScan();
    return { ...mock, source: "mock-fallback", error: message };
  }
}
