/**
 * vendors.ts
 * Vendor Intelligence API routes — uses bun:sqlite directly for reliability.
 */

import { Hono } from "hono";
import { Database } from "bun:sqlite";
import { createId } from "@paralleldrive/cuid2";
import { searchVendors } from "../lib/vendor-search";
import { getVendorAwardHistory } from "../lib/usaspending";
import { scoreVendor } from "../lib/vendor-scoring";

function getDb() { return new Database(process.cwd() + "/dev.db"); }

const vendorsRouter = new Hono();

// ── POST /search ───────────────────────────────────────────────────────────────
vendorsRouter.post("/search", async (c) => {
  const body = await c.req.json<{
    opportunityId?: string; naicsCode?: string; state?: string;
    setAsideType?: string; keywords?: string;
  }>();

  let naicsCode = body.naicsCode;
  let state = body.state;
  let setAsideType = body.setAsideType;
  const opportunityId = body.opportunityId;

  if (opportunityId && !naicsCode) {
    const db = getDb();
    const opp = db.query(`SELECT naicsCode, state, setAside FROM Opportunity WHERE id = ?`).get(opportunityId) as any;
    db.close();
    if (!opp) return c.json({ error: { message: "Opportunity not found", code: "NOT_FOUND" } }, 404);
    naicsCode = opp.naicsCode ?? undefined;
    state = opp.state ?? state ?? undefined;
    setAsideType = opp.setAside ?? setAsideType ?? undefined;
  }

  if (!naicsCode) return c.json({ error: { message: "naicsCode is required", code: "VALIDATION_ERROR" } }, 400);
  if (!process.env.SAM_API_KEY) return c.json({ error: { message: "SAM_API_KEY not configured", code: "CONFIG_ERROR" } }, 503);

  try {
    const vendors = await searchVendors({ naicsCode, state, setAsideType, keywords: body.keywords });
    if (!vendors.length) return c.json({ data: { vendors: [], count: 0, cached: false } });

    const scored = [];
    const db = getDb();

    for (const vendor of vendors) {
      const history = await getVendorAwardHistory(vendor.uei, naicsCode, state);
      const vendorRow = db.query(`SELECT id FROM Vendor WHERE uei = ?`).get(vendor.uei) as any;
      if (!vendorRow) continue;
      const vendorId = vendorRow.id;

      db.run(`UPDATE Vendor SET totalAwardedAmount=?, awardCount=?, lastAwardDate=? WHERE id=?`,
        [history.totalAwardedAmount, history.awardCount,
         history.mostRecentAward ? new Date(history.mostRecentAward).toISOString() : null, vendorId]);

      for (const award of history.awards) {
        const awardDbId = award.awardId ?? `${vendorId}-${award.awardDate}-${Math.random().toString(36).slice(2, 8)}`;
        const existing = db.query(`SELECT id FROM VendorAward WHERE id = ?`).get(awardDbId);
        if (existing) {
          db.run(`UPDATE VendorAward SET awardAmount=?, agencyName=?, description=?, placeOfPerformance=? WHERE id=?`,
            [award.awardAmount, award.agencyName, award.description, award.placeOfPerformance, awardDbId]);
        } else {
          db.run(`INSERT INTO VendorAward (id, vendorId, awardId, awardAmount, awardDate, naicsCode, agencyName, description, placeOfPerformance) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [awardDbId, vendorId, award.awardId, award.awardAmount,
             award.awardDate ? new Date(award.awardDate).toISOString() : null,
             award.naicsCode, award.agencyName, award.description, award.placeOfPerformance]);
        }
      }

      const result = scoreVendor(vendor, history, naicsCode, state, setAsideType);

      if (opportunityId) {
        const existingMatch = db.query(`SELECT id FROM OpportunityVendorMatch WHERE opportunityId = ? AND vendorId = ?`).get(opportunityId, vendorId) as any;
        if (existingMatch) {
          db.run(`UPDATE OpportunityVendorMatch SET score=?, scoreBreakdown=? WHERE id=?`,
            [result.score, JSON.stringify(result.breakdown), existingMatch.id]);
        } else {
          db.run(`INSERT INTO OpportunityVendorMatch (id, opportunityId, vendorId, score, scoreBreakdown, inTeamingList, createdAt) VALUES (?, ?, ?, ?, ?, 0, datetime('now'))`,
            [createId(), opportunityId, vendorId, result.score, JSON.stringify(result.breakdown)]);
        }
      }

      scored.push({
        vendorId, uei: vendor.uei, cageCode: vendor.cageCode,
        legalBusinessName: vendor.legalBusinessName, dbaName: vendor.dbaName,
        state: vendor.state, address: vendor.address,
        pocName: vendor.pocName, pocEmail: vendor.pocEmail, pocPhone: vendor.pocPhone,
        entityStatus: vendor.entityStatus,
        socioEconomicCategories: vendor.socioEconomicCategories,
        naicsCodes: vendor.naicsCodes,
        capabilityStatement: vendor.capabilityStatement,
        registrationExpiration: vendor.registrationExpiration,
        score: result.score, scoreBreakdown: result.breakdown,
        totalAwardedAmount: history.totalAwardedAmount,
        awardCount: history.awardCount, largestAward: history.largestAward,
        mostRecentAward: history.mostRecentAward,
        agenciesWorkedWith: history.agenciesWorkedWith,
        recentContracts: history.awards.slice(0, 3).map((a) => ({
          description: a.description, amount: a.awardAmount, agency: a.agencyName, date: a.awardDate,
        })),
      });
    }

    db.close();
    scored.sort((a, b) => b.score - a.score);
    return c.json({ data: { vendors: scored, count: scored.length, cached: false } });
  } catch (err: any) {
    console.error("[vendors/search] Error:", err.message, err.stack);
    return c.json({ error: { message: err.message, code: "INTERNAL_ERROR" } }, 500);
  }
});

// ── GET / ──────────────────────────────────────────────────────────────────────
vendorsRouter.get("/", async (c) => {
  const limit = Math.min(Number(c.req.query("limit") ?? 50), 200);
  const state = c.req.query("state");
  const naics = c.req.query("naics");

  try {
    const db = getDb();
    let rows: any[];

    if (naics && state) {
      rows = db.query(`SELECT DISTINCT v.* FROM Vendor v JOIN VendorNaics vn ON vn.vendorId = v.id WHERE vn.naics = ? AND v.state = ? ORDER BY v.totalAwardedAmount DESC LIMIT ?`).all(naics, state, limit) as any[];
    } else if (naics) {
      rows = db.query(`SELECT DISTINCT v.* FROM Vendor v JOIN VendorNaics vn ON vn.vendorId = v.id WHERE vn.naics = ? ORDER BY v.totalAwardedAmount DESC LIMIT ?`).all(naics, limit) as any[];
    } else if (state) {
      rows = db.query(`SELECT * FROM Vendor WHERE state = ? ORDER BY totalAwardedAmount DESC LIMIT ?`).all(state, limit) as any[];
    } else {
      rows = db.query(`SELECT * FROM Vendor ORDER BY totalAwardedAmount DESC LIMIT ?`).all(limit) as any[];
    }

    const enriched = rows.map((v: any) => {
      const naicsCodes = (db.query(`SELECT naics FROM VendorNaics WHERE vendorId = ?`).all(v.id) as any[]).map((n: any) => n.naics);
      const certs = (db.query(`SELECT type FROM VendorCertification WHERE vendorId = ?`).all(v.id) as any[]).map((c2: any) => c2.type);
      return { ...v, naicsCodes, certifications: certs };
    });
    db.close();
    return c.json({ data: enriched });
  } catch (err: any) {
    console.error("[vendors/list] Error:", err.message);
    return c.json({ data: [] });
  }
});

// ── GET /:id ───────────────────────────────────────────────────────────────────
vendorsRouter.get("/:id", async (c) => {
  const id = c.req.param("id");
  try {
    const db = getDb();
    const vendor = db.query(`SELECT * FROM Vendor WHERE id = ?`).get(id) as any;
    if (!vendor) { db.close(); return c.json({ error: { message: "Not found", code: "NOT_FOUND" } }, 404); }
    const naicsCodes = db.query(`SELECT * FROM VendorNaics WHERE vendorId = ?`).all(id) as any[];
    const certs = db.query(`SELECT * FROM VendorCertification WHERE vendorId = ?`).all(id) as any[];
    const awards = db.query(`SELECT * FROM VendorAward WHERE vendorId = ? ORDER BY awardDate DESC LIMIT 20`).all(id) as any[];
    db.close();
    return c.json({ data: { ...vendor, naicsCodes, certifications: certs, awards } });
  } catch (err: any) {
    return c.json({ error: { message: err.message, code: "INTERNAL_ERROR" } }, 500);
  }
});

// ── GET /opportunity/:opportunityId ────────────────────────────────────────────
vendorsRouter.get("/opportunity/:opportunityId", async (c) => {
  const opportunityId = c.req.param("opportunityId");
  try {
    const db = getDb();
    const matches = db.query(
      `SELECT m.*, v.uei, v.cageCode, v.legalBusinessName, v.dbaName, v.state, v.address,
              v.pocName, v.pocEmail, v.pocPhone, v.entityStatus, v.totalAwardedAmount,
              v.awardCount, v.lastAwardDate, v.registrationExpiration
       FROM OpportunityVendorMatch m JOIN Vendor v ON v.id = m.vendorId
       WHERE m.opportunityId = ? ORDER BY m.score DESC`
    ).all(opportunityId) as any[];

    const result = matches.map((m: any) => {
      const naicsCodes = (db.query(`SELECT naics FROM VendorNaics WHERE vendorId = ?`).all(m.vendorId) as any[]).map((n: any) => n.naics);
      const certs = (db.query(`SELECT type FROM VendorCertification WHERE vendorId = ?`).all(m.vendorId) as any[]).map((c2: any) => c2.type);
      const awards = db.query(`SELECT * FROM VendorAward WHERE vendorId = ? ORDER BY awardDate DESC LIMIT 5`).all(m.vendorId) as any[];
      return {
        matchId: m.id, score: m.score,
        scoreBreakdown: m.scoreBreakdown ? JSON.parse(m.scoreBreakdown) : null,
        inTeamingList: Boolean(m.inTeamingList), createdAt: m.createdAt,
        vendor: {
          id: m.vendorId, uei: m.uei, cageCode: m.cageCode,
          legalBusinessName: m.legalBusinessName, dbaName: m.dbaName,
          state: m.state, address: m.address, pocName: m.pocName,
          pocEmail: m.pocEmail, pocPhone: m.pocPhone,
          entityStatus: m.entityStatus, totalAwardedAmount: m.totalAwardedAmount,
          awardCount: m.awardCount, lastAwardDate: m.lastAwardDate,
          registrationExpiration: m.registrationExpiration,
          naicsCodes, certifications: certs, recentAwards: awards,
        },
      };
    });
    db.close();
    return c.json({ data: result });
  } catch (err: any) {
    return c.json({ data: [] });
  }
});

// ── POST /opportunity/:opportunityId/team/:vendorId ───────────────────────────
vendorsRouter.post("/opportunity/:opportunityId/team/:vendorId", async (c) => {
  const { opportunityId, vendorId } = c.req.param();
  try {
    const db = getDb();
    const match = db.query(`SELECT id, inTeamingList FROM OpportunityVendorMatch WHERE opportunityId = ? AND vendorId = ?`).get(opportunityId, vendorId) as any;
    if (!match) {
      const vendor = db.query(`SELECT id FROM Vendor WHERE id = ?`).get(vendorId) as any;
      if (!vendor) { db.close(); return c.json({ error: { message: "Vendor not found" } }, 404); }
      db.run(`INSERT INTO OpportunityVendorMatch (id, opportunityId, vendorId, score, inTeamingList, createdAt) VALUES (?, ?, ?, 0, 1, datetime('now'))`, [createId(), opportunityId, vendorId]);
      db.close();
      return c.json({ data: { inTeamingList: true } });
    }
    const newVal = match.inTeamingList ? 0 : 1;
    db.run(`UPDATE OpportunityVendorMatch SET inTeamingList = ? WHERE id = ?`, [newVal, match.id]);
    db.close();
    return c.json({ data: { inTeamingList: Boolean(newVal) } });
  } catch (err: any) {
    return c.json({ error: { message: err.message } }, 500);
  }
});

// ── POST /:id/outreach ─────────────────────────────────────────────────────────
vendorsRouter.post("/:id/outreach", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json<{ opportunityTitle?: string; opportunityId?: string }>().catch(() => ({}));

  try {
    const db = getDb();
    const vendor = db.query(`SELECT * FROM Vendor WHERE id = ?`).get(id) as any;
    if (!vendor) { db.close(); return c.json({ error: { message: "Vendor not found" } }, 404); }

    const certs = (db.query(`SELECT type FROM VendorCertification WHERE vendorId = ?`).all(id) as any[]).map((c2: any) => c2.type);
    const awards = db.query(`SELECT * FROM VendorAward WHERE vendorId = ? ORDER BY awardDate DESC LIMIT 2`).all(id) as any[];

    let oppTitle = body.opportunityTitle ?? "our upcoming federal contract pursuit";
    if (body.opportunityId && !body.opportunityTitle) {
      const opp = db.query(`SELECT title FROM Opportunity WHERE id = ?`).get(body.opportunityId) as any;
      if (opp) oppTitle = opp.title;
    }
    db.close();

    const certStr = certs.join(", ");
    const recentWork = awards[0] ? `including recent work with ${awards[0].agencyName ?? "federal agencies"}` : "with federal contracting experience";

    const emailText = `Subject: Teaming Opportunity — ${oppTitle}\n\nDear ${vendor.pocName ?? vendor.legalBusinessName} Team,\n\nI hope this message finds you well. My name is [Your Name] from TSW Consulting, Inc. (UEI: DK4ACKXK4D33, CAGE: 1Z5U9).\n\nWe are currently pursuing "${oppTitle}" and believe ${vendor.legalBusinessName} would be an excellent teaming partner given your expertise${certStr ? ` as a ${certStr} firm` : ""} ${recentWork}.\n\nWould you be open to a brief call this week to discuss alignment?\n\n${vendor.pocEmail ? `Email: ${vendor.pocEmail}` : ""}${vendor.pocPhone ? `\nPhone: ${vendor.pocPhone}` : ""}\n\nBest regards,\n[Your Name]\nTSW Consulting, Inc.`;

    return c.json({ data: { emailText, vendorName: vendor.legalBusinessName } });
  } catch (err: any) {
    return c.json({ error: { message: err.message } }, 500);
  }
});

export { vendorsRouter };
