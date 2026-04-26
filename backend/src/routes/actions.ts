import { Hono } from "hono";

/**
 * Action routes — powers the full pipeline:
 *   Scan → AI Score → Pipeline → Proposals → Approvals
 * Each endpoint does compute-heavy work and returns data for frontend to save to Supabase.
 */
const actionsRouter = new Hono();

// ── Scan lock — prevents concurrent scans from hanging ────────────────────
let scanInProgress = false;
let scanStartedAt: number | null = null;
const SCAN_TIMEOUT_MS = 5 * 60 * 1000; // Force-release lock after 5 minutes

function acquireScanLock(): boolean {
  // Auto-release stale locks
  if (scanInProgress && scanStartedAt && Date.now() - scanStartedAt > SCAN_TIMEOUT_MS) {
    console.warn("[scan] Force-releasing stale scan lock");
    scanInProgress = false;
    scanStartedAt = null;
  }
  if (scanInProgress) return false;
  scanInProgress = true;
  scanStartedAt = Date.now();
  return true;
}

function releaseScanLock() {
  scanInProgress = false;
  scanStartedAt = null;
}

// Status endpoint so frontend can check
actionsRouter.get("/scan/status", (c) => {
  return c.json({
    data: {
      in_progress: scanInProgress,
      started_at: scanStartedAt ? new Date(scanStartedAt).toISOString() : null,
      elapsed_ms: scanStartedAt ? Date.now() - scanStartedAt : 0,
    },
  });
});

// ── Company profile (used for AI scoring & proposal gen) ──────────────────
const COMPANY_PROFILE = {
  name: "TSW Consulting, Inc.",
  uei: process.env.UEI || "DK4ACKXK4D33",
  cage: process.env.CAGE_CODE || "1Z5U9",
  coreNaics: ["541512", "541519", "541511", "541715", "518210"],
  capabilities: [
    "cybersecurity",
    "cloud migration",
    "IT modernization",
    "data analytics",
    "AI/ML",
    "DevSecOps",
    "software development",
    "systems integration",
  ],
  setAsideEligible: ["Small Business", "Total Small Business"],
};

// ── SAM.gov scan ───────────────────────────────────────────────────────────
const SAM_BASE = "https://api.sam.gov/opportunities/v2/search";
const TARGET_NAICS = ["541512", "541519", "541511", "541715"];

interface SamOpp {
  noticeId: string;
  title: string;
  solicitationNumber?: string;
  fullParentPathName?: string;
  fullParentPathCode?: string;
  postedDate?: string;
  type?: string;
  baseType?: string;
  typeOfSetAsideDescription?: string;
  typeOfSetAside?: string;
  responseDeadLine?: string;
  naicsCode?: string;
  naicsCodes?: string[];
  classificationCode?: string;
  active?: string;
  archiveDate?: string;
  archiveType?: string;
  placeOfPerformance?: {
    city?: { code?: string; name?: string };
    state?: { code?: string; name?: string };
    zip?: string;
    country?: { code?: string; name?: string };
  };
  description?: string;
  uiLink?: string;
  award?: { amount?: number; date?: string; number?: string };
  pointOfContact?: Array<{
    type?: string;
    fullName?: string;
    email?: string;
    phone?: string;
    fax?: string;
    title?: string;
  }>;
  officeAddress?: {
    city?: string;
    state?: string;
    zipcode?: string;
    countryCode?: string;
  };
  resourceLinks?: string[];
  additionalInfoLink?: string;
  organizationType?: string;
}

function toSamDate(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${m}/${day}/${d.getFullYear()}`;
}

const AGENCY_MAP: Record<string, string> = {
  "dept of defense": "Department of Defense",
  "department of defense": "Department of Defense",
  "dept of homeland security": "Department of Homeland Security",
  "department of homeland security": "Department of Homeland Security",
  "dept of veterans affairs": "Department of Veterans Affairs",
  "department of veterans affairs": "Department of Veterans Affairs",
  "general services administration": "General Services Administration",
  "dept of health and human services": "Department of Health and Human Services",
  "dept of energy": "Department of Energy",
  "department of energy": "Department of Energy",
  "dept of transportation": "Department of Transportation",
  "department of state": "Department of State",
  "dept of justice": "Department of Justice",
  "national aeronautics and space administration": "NASA",
};

function extractAgency(path?: string): string {
  if (!path) return "Unknown Agency";
  const first = path.split(".")[0]?.trim().toLowerCase() ?? "";
  return AGENCY_MAP[first] ?? path.split(".")[0]?.trim() ?? "Unknown Agency";
}

function extractLocation(pop?: SamOpp["placeOfPerformance"]): string | null {
  if (!pop) return null;
  const city = pop.city?.name;
  const state = pop.state?.code;
  if (city && state) return `${city}, ${state}`;
  if (state) return state;
  return null;
}

function extractState(pop?: SamOpp["placeOfPerformance"]): string | null {
  return pop?.state?.code ?? null;
}

const SET_ASIDE_MAP: Record<string, string> = {
  SBA: "Total Small Business",
  "8A": "8(a)",
  "8AN": "8(a)",
  HZC: "HUBZone",
  SDVOSBC: "SDVOSB",
  SDVOSBS: "SDVOSB",
  WOSB: "WOSB",
  EDWOSB: "WOSB",
  ESB: "Small Business",
};

function normalizeSetAside(code?: string, desc?: string): string | null {
  if (code && SET_ASIDE_MAP[code]) return SET_ASIDE_MAP[code];
  if (desc && desc.toLowerCase() !== "none" && desc.trim()) return desc.trim();
  return null;
}

actionsRouter.post("/scan", async (c) => {
  // ── Acquire scan lock ──
  if (!acquireScanLock()) {
    const elapsed = scanStartedAt ? Math.round((Date.now() - scanStartedAt) / 1000) : 0;
    return c.json({
      error: `A scan is already in progress (running for ${elapsed}s). Please wait for it to finish.`,
      scan_in_progress: true,
      elapsed_seconds: elapsed,
    }, 429);
  }

  try {
    const apiKey = process.env.SAM_API_KEY;
    if (!apiKey) {
      return c.json({ error: "SAM_API_KEY not configured" }, 500);
    }

    const body = await c.req.json<{ naics?: string[]; days?: number }>().catch(() => ({}));
    const naicsCodes = body.naics || TARGET_NAICS;
    const days = body.days || 30;

    const now = new Date();
    const from = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

    const allRawOpps: SamOpp[] = [];
    const errors: string[] = [];
    let totalScanned = 0;

    for (const naics of naicsCodes) {
      const params = new URLSearchParams({
        api_key: apiKey,
        postedFrom: toSamDate(from),
        postedTo: toSamDate(now),
        ncode: naics,
        ptype: "o,p,k,r",
        limit: "25",
        offset: "0",
      });

      try {
        const resp = await fetch(`${SAM_BASE}?${params.toString()}`, {
          headers: { Accept: "application/json" },
          signal: AbortSignal.timeout(30_000),
        });

        if (resp.status === 429) {
          errors.push(`Rate limited on NAICS ${naics}`);
          break;
        }

        if (!resp.ok) {
          errors.push(`HTTP ${resp.status} on NAICS ${naics}`);
          continue;
        }

        const data = (await resp.json()) as { opportunitiesData?: SamOpp[]; totalRecords?: number };
        const opps = data.opportunitiesData ?? [];
        totalScanned += opps.length;

        for (const opp of opps) {
          if (!opp.noticeId || !opp.title) continue;
          if (opp.responseDeadLine && new Date(opp.responseDeadLine) < now) continue;
          allRawOpps.push(opp);
        }

        await new Promise((r) => setTimeout(r, 1200));
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        errors.push(`Error on NAICS ${naics}: ${msg}`);
      }
    }

    // ── Save results using bun:sqlite directly (bypasses flaky Prisma LibSQL adapter) ──
    let savedCount = 0;
    const normalized: Record<string, unknown>[] = [];

    if (allRawOpps.length > 0) {
      try {
        const { Database } = await import("bun:sqlite");
        const dbPath = process.cwd() + "/dev.db";
        const sqlite = new Database(dbPath);

        const upsert = sqlite.prepare(
          `INSERT INTO Opportunity (
            id, externalId, source, title, agency, subTier, naicsCode, setAside,
            location, state, ceilingValue, deadline, postedDate, noticeType,
            description, samLink, classificationCode, officeAddress, contactsJson,
            attachmentsJson, archiveDate, setAsideDescription, fullParentPath,
            status, rawData, createdAt, updatedAt
          ) VALUES (?,?,'sam.gov',?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'open',?,?,?)
          ON CONFLICT(externalId) DO UPDATE SET
            title=excluded.title, agency=excluded.agency, subTier=excluded.subTier,
            naicsCode=excluded.naicsCode, setAside=excluded.setAside, location=excluded.location,
            state=excluded.state, ceilingValue=excluded.ceilingValue, deadline=excluded.deadline,
            postedDate=excluded.postedDate, noticeType=excluded.noticeType, description=excluded.description,
            samLink=excluded.samLink, classificationCode=excluded.classificationCode,
            officeAddress=excluded.officeAddress, contactsJson=excluded.contactsJson,
            attachmentsJson=excluded.attachmentsJson, archiveDate=excluded.archiveDate,
            setAsideDescription=excluded.setAsideDescription, fullParentPath=excluded.fullParentPath,
            rawData=excluded.rawData, updatedAt=excluded.updatedAt`
        );

        // Use a transaction for faster bulk insert
        const insertAll = sqlite.transaction(() => {
          for (const opp of allRawOpps) {
            const extId = opp.solicitationNumber || opp.noticeId || "";
            if (!extId) continue;
            try {
              const id = crypto.randomUUID().replace(/-/g, "").slice(0, 25);
              const ts = new Date().toISOString();
              const agency = extractAgency(opp.fullParentPathName);
              const subTier = opp.fullParentPathName?.split(".").slice(1).join(" > ") || null;
              const setAside = normalizeSetAside(opp.typeOfSetAside, opp.typeOfSetAsideDescription);
              const location = extractLocation(opp.placeOfPerformance);
              const state = extractState(opp.placeOfPerformance);
              const contactsJson = opp.pointOfContact ? JSON.stringify(opp.pointOfContact) : null;
              const attachmentsJson = opp.resourceLinks ? JSON.stringify(opp.resourceLinks) : null;
              const officeAddr = opp.officeAddress ? JSON.stringify(opp.officeAddress) : null;

              upsert.run(
                id, extId,
                String(opp.title || ""),
                agency,
                subTier,
                opp.naicsCode || null,
                setAside,
                location,
                state,
                opp.award?.amount || null,
                opp.responseDeadLine ? String(opp.responseDeadLine) : null,
                opp.postedDate || null,
                opp.type || null,
                opp.description || null,
                opp.uiLink || null,
                opp.classificationCode || null,
                officeAddr,
                contactsJson,
                attachmentsJson,
                opp.archiveDate || null,
                opp.typeOfSetAsideDescription || null,
                opp.fullParentPathName || null,
                JSON.stringify(opp),
                ts, ts
              );
              savedCount++;

              normalized.push({
                solicitation_number: extId,
                title: opp.title,
                department: agency,
                sub_tier: subTier,
                estimated_value: opp.award?.amount || 0,
                response_deadline: opp.responseDeadLine || null,
                posted_date: opp.postedDate || null,
                type_of_set_aside: setAside,
                naics_code: opp.naicsCode || null,
                state,
                place_of_performance: location,
                notice_type: opp.type || null,
                sam_notice_id: opp.noticeId,
                sam_ui_link: opp.uiLink || null,
              });
            } catch (e) {
              console.error("[scan] Row save error:", e);
            }
          }
        });

        insertAll();
        sqlite.close();
      } catch (dbErr) {
        console.error("[scan] Database save error:", dbErr);
        errors.push("Database save partially failed");
      }
    }

    return c.json({
      data: {
        opportunities: normalized,
        totalScanned,
        newCount: normalized.length,
        savedCount,
        naicsSearched: naicsCodes,
        errors: errors.length > 0 ? errors : undefined,
        timestamp: now.toISOString(),
      },
    });
  } finally {
    releaseScanLock();
  }
});

// ── Fetch SAM.gov description text ─────────────────────────────────────────
actionsRouter.get("/description", async (c) => {
  const descUrl = c.req.query("url");
  if (!descUrl || !descUrl.includes("sam.gov")) {
    return c.json({ error: "Missing or invalid description URL" }, 400);
  }

  try {
    const resp = await fetch(descUrl, {
      headers: { Accept: "text/html, text/plain, */*" },
      signal: AbortSignal.timeout(15_000),
    });
    if (!resp.ok) {
      return c.json({ error: `SAM.gov returned ${resp.status}` }, 502);
    }
    const text = await resp.text();
    return c.json({ data: { description: text } });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return c.json({ error: msg }, 502);
  }
});

// ── AI Match / Score ───────────────────────────────────────────────────────
actionsRouter.post("/ai-score", async (c) => {
  const openaiKey = process.env.OPENAI_API_KEY;

  const body = await c.req.json<{
    opportunities: Array<{
      id: string;
      title: string;
      department: string;
      naics_code?: string | null;
      type_of_set_aside?: string | null;
      estimated_value?: number;
      description?: string | null;
      state?: string | null;
    }>;
  }>();

  if (!body.opportunities || body.opportunities.length === 0) {
    return c.json({ error: "No opportunities provided" }, 400);
  }

  const results: Array<{
    opportunity_id: string;
    score_total: number;
    explanation_jsonb: Record<string, unknown>;
    recommended_action: string;
    risk_flags: string[];
    gap_analysis: string;
  }> = [];

  for (const opp of body.opportunities) {
    if (openaiKey && !openaiKey.includes("n0tr3al")) {
      try {
        const prompt = `You are an AI scoring engine for federal government contracting.

Score this opportunity for ${COMPANY_PROFILE.name} (UEI: ${COMPANY_PROFILE.uei}, CAGE: ${COMPANY_PROFILE.cage}).

Company capabilities: ${COMPANY_PROFILE.capabilities.join(", ")}
Core NAICS codes: ${COMPANY_PROFILE.coreNaics.join(", ")}
Set-aside eligibility: ${COMPANY_PROFILE.setAsideEligible.join(", ")}

Opportunity:
- Title: ${opp.title}
- Agency: ${opp.department}
- NAICS: ${opp.naics_code || "Not specified"}
- Set-Aside: ${opp.type_of_set_aside || "Full & Open"}
- Estimated Value: ${opp.estimated_value ? `$${opp.estimated_value.toLocaleString()}` : "Not specified"}
- Location: ${opp.state || "Not specified"}
- Description: ${(opp.description || "").slice(0, 500)}

Return a JSON object (no markdown, just raw JSON):
{
  "score": <number 0-100>,
  "summary": "<1-2 sentence explanation>",
  "strengths": ["<strength1>", "<strength2>"],
  "risks": ["<risk1>"],
  "gap_analysis": "<what the company would need to address>",
  "recommended_action": "<pursue|watch|skip>"
}`;

        const aiResp = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${openaiKey}`,
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            messages: [{ role: "user", content: prompt }],
            temperature: 0.3,
            max_tokens: 500,
          }),
        });

        if (aiResp.ok) {
          const aiData = (await aiResp.json()) as {
            choices: Array<{ message: { content: string } }>;
          };
          const content = aiData.choices?.[0]?.message?.content ?? "";
          const jsonMatch = content.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            results.push({
              opportunity_id: opp.id,
              score_total: (parsed.score ?? 50) / 100,
              explanation_jsonb: {
                summary: parsed.summary ?? "",
                strengths: parsed.strengths ?? [],
                model: "gpt-4o-mini",
              },
              recommended_action: parsed.recommended_action ?? "watch",
              risk_flags: parsed.risks ?? [],
              gap_analysis: parsed.gap_analysis ?? "",
            });
            continue;
          }
        }
      } catch {
        // Fall through to heuristic
      }
    }

    // Heuristic fallback scoring
    let score = 40;
    const strengths: string[] = [];
    const risks: string[] = [];

    if (opp.naics_code && COMPANY_PROFILE.coreNaics.includes(opp.naics_code)) {
      score += 20;
      strengths.push("Core NAICS alignment");
    } else if (opp.naics_code) {
      score += 8;
      strengths.push("Adjacent NAICS code");
    }

    if (opp.type_of_set_aside) {
      if (COMPANY_PROFILE.setAsideEligible.some((s) => opp.type_of_set_aside?.includes(s))) {
        score += 15;
        strengths.push("Set-aside eligibility match");
      } else {
        score += 5;
        risks.push("May not meet set-aside requirements");
      }
    } else {
      score += 5;
      strengths.push("Full and open competition");
    }

    if (opp.estimated_value && opp.estimated_value >= 5_000_000) {
      score += 15;
      strengths.push("High-value contract");
    } else if (opp.estimated_value && opp.estimated_value >= 1_000_000) {
      score += 10;
      strengths.push("Mid-range contract value");
    }

    const titleLower = (opp.title || "").toLowerCase();
    const capMatch = COMPANY_PROFILE.capabilities.filter((c) => titleLower.includes(c));
    if (capMatch.length > 0) {
      score += Math.min(capMatch.length * 5, 15);
      strengths.push(`Capability alignment: ${capMatch.join(", ")}`);
    }

    score = Math.min(score, 95);
    const action = score >= 75 ? "pursue" : score >= 55 ? "watch" : "skip";

    results.push({
      opportunity_id: opp.id,
      score_total: score / 100,
      explanation_jsonb: {
        summary: `${score >= 75 ? "Strong" : score >= 55 ? "Moderate" : "Low"} match based on ${strengths.join(", ") || "general assessment"}.`,
        strengths,
        model: openaiKey && !openaiKey.includes("n0tr3al") ? "gpt-4o-mini-fallback" : "heuristic",
      },
      recommended_action: action,
      risk_flags: risks,
      gap_analysis:
        risks.length > 0 ? `Address: ${risks.join("; ")}` : "No significant gaps identified.",
    });
  }

  return c.json({
    data: {
      scores: results,
      scored: results.length,
      model: openaiKey && !openaiKey.includes("n0tr3al") ? "gpt-4o-mini" : "heuristic",
      timestamp: new Date().toISOString(),
    },
  });
});

// ── Generate Proposal (AI-drafted) ─────────────────────────────────────────
actionsRouter.post("/generate-proposal", async (c) => {
  const openaiKey = process.env.OPENAI_API_KEY;

  const body = await c.req.json<{
    opportunity_id: string;
    title: string;
    department: string;
    naics?: string | null;
    estimated_value?: number;
    description?: string | null;
    set_aside?: string | null;
  }>();

  if (!body.opportunity_id || !body.title) {
    return c.json({ error: "opportunity_id and title are required" }, 400);
  }

  const startMs = Date.now();
  let tokensUsed = 0;
  let model = "template";

  let sections = {
    executive_summary: `Executive summary for: ${body.title}\n\n${COMPANY_PROFILE.name} proposes to deliver comprehensive solutions for ${body.department}. Our team brings deep expertise in ${COMPANY_PROFILE.capabilities.slice(0, 3).join(", ")}, directly aligned with the requirements of this opportunity.`,
    technical_approach: `Technical Approach for: ${body.title}\n\nOur approach leverages proven methodologies and cutting-edge technology to deliver on the objectives outlined in this solicitation. Key elements include:\n\n1. Requirements Analysis & Planning\n2. Solution Architecture & Design\n3. Agile Development & Implementation\n4. Testing, Validation & Quality Assurance\n5. Deployment, Training & Transition\n6. Ongoing Operations & Maintenance`,
    past_performance: `Past Performance\n\n${COMPANY_PROFILE.name} (CAGE: ${COMPANY_PROFILE.cage}, UEI: ${COMPANY_PROFILE.uei}) has successfully delivered similar services to federal agencies.`,
    pricing_narrative: `Pricing Strategy\n\nOur pricing model balances competitive positioning with sustainable delivery quality.`,
  };

  if (openaiKey && !openaiKey.includes("n0tr3al")) {
    try {
      const prompt = `You are a federal government proposal writer for ${COMPANY_PROFILE.name}.

Generate proposal sections for this opportunity:
- Title: ${body.title}
- Agency: ${body.department}
- NAICS: ${body.naics || "N/A"}
- Value: ${body.estimated_value ? `$${body.estimated_value.toLocaleString()}` : "TBD"}
- Set-Aside: ${body.set_aside || "Full & Open"}
- Description: ${(body.description || "").slice(0, 800)}

Company: ${COMPANY_PROFILE.name} (UEI: ${COMPANY_PROFILE.uei}, CAGE: ${COMPANY_PROFILE.cage})
Capabilities: ${COMPANY_PROFILE.capabilities.join(", ")}

Return JSON with these fields (each 2-4 paragraphs, professional federal proposal tone):
{
  "executive_summary": "...",
  "technical_approach": "...",
  "past_performance": "...",
  "pricing_narrative": "..."
}`;

      const aiResp = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [{ role: "user", content: prompt }],
          temperature: 0.5,
          max_tokens: 2000,
        }),
      });

      if (aiResp.ok) {
        const aiData = (await aiResp.json()) as {
          choices: Array<{ message: { content: string } }>;
          usage?: { total_tokens?: number };
        };
        const content = aiData.choices?.[0]?.message?.content ?? "";
        tokensUsed = aiData.usage?.total_tokens ?? 0;
        model = "gpt-4o-mini";
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          sections = {
            executive_summary: parsed.executive_summary || sections.executive_summary,
            technical_approach: parsed.technical_approach || sections.technical_approach,
            past_performance: parsed.past_performance || sections.past_performance,
            pricing_narrative: parsed.pricing_narrative || sections.pricing_narrative,
          };
        }
      }
    } catch {
      // Fall through to template
    }
  }

  const durationMs = Date.now() - startMs;

  return c.json({
    data: {
      opportunity_id: body.opportunity_id,
      sections,
      generated_by: model === "gpt-4o-mini" ? "ProposalWriterAgent" : "TemplateEngine",
      model,
      tokens_used: tokensUsed,
      duration_ms: durationMs,
      timestamp: new Date().toISOString(),
    },
  });
});

export { actionsRouter };
