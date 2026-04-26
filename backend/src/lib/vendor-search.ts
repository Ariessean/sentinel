/**
 * vendor-search.ts
 * Queries SAM.gov Entity Management API for active registered vendors.
 * Uses bun:sqlite directly (same pattern as scan endpoint) for reliability.
 * Caches results: skips re-search for same NAICS/state/set-aside within 24 hours.
 */

import { Database } from "bun:sqlite";
import { createId } from "@paralleldrive/cuid2";

const SAM_BASE = "https://api.sam.gov/entity-information/v3/entities";
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const MAX_RESULTS = 50;

function getDb() {
  return new Database(process.cwd() + "/dev.db");
}

export interface NormalizedVendor {
  uei: string;
  cageCode: string | null;
  legalBusinessName: string;
  dbaName: string | null;
  state: string | null;
  address: string | null;
  pocName: string | null;
  pocEmail: string | null;
  pocPhone: string | null;
  entityStatus: string;
  socioEconomicCategories: string[];
  naicsCodes: string[];
  primaryNaics: string | null;
  registrationStart: Date | null;
  registrationExpiration: Date | null;
  capabilityStatement: string | null;
}

export interface VendorSearchParams {
  naicsCode: string;
  state?: string;
  setAsideType?: string;
  keywords?: string;
}

function logToDb(level: string, message: string, metadata?: object, searchRunId?: string) {
  try {
    const db = getDb();
    db.run(
      `INSERT INTO VendorSearchLog (id, searchRunId, level, message, metadata, createdAt) VALUES (?, ?, ?, ?, ?, datetime('now'))`,
      [createId(), searchRunId ?? null, level, message, metadata ? JSON.stringify(metadata) : null]
    );
    db.close();
  } catch {
    console.error(`[vendor-search log] ${level}: ${message}`);
  }
}

function normalizeEntity(entity: any): NormalizedVendor | null {
  try {
    const core = entity.entityRegistration ?? {};
    const assertions = entity.assertions ?? {};
    const physAddr = entity.coreData?.physicalAddress ?? {};
    const pocs = entity.pointsOfContact ?? {};
    const govtPoc = pocs.governmentBusinessPOC ?? pocs.electronicBusinessPOC ?? {};
    const naicsData = assertions.goodsAndServices?.naicsList ?? [];

    const uei = core.ueiSAM;
    if (!uei) return null;

    const status = core.registrationStatus ?? "Unknown";
    if (status !== "Active") return null;

    const naicsCodes: string[] = naicsData.map((n: any) => n.naicsCode).filter(Boolean);
    const primaryNaics = naicsData.find((n: any) => n.isPrimary)?.naicsCode ?? naicsCodes[0] ?? null;

    const socioFlags: string[] = [];
    if (core.sdvobFlag === "Y") socioFlags.push("SDVOSB");
    if (core.vobFlag === "Y") socioFlags.push("VOSB");
    if (core.womenOwnedFlag === "Y") socioFlags.push("WOSB");
    if (core.hubZoneCertified === "Y") socioFlags.push("HUBZone");
    if (core.sbaBusinessTypeList?.length) socioFlags.push("Small Business");
    if (core.eightABusinessTypeList?.length) socioFlags.push("8(a)");

    const addrParts = [
      physAddr.addressLine1,
      physAddr.city,
      physAddr.stateOrProvinceCode,
      physAddr.zipCode,
    ].filter(Boolean);

    return {
      uei,
      cageCode: core.cageCode ?? null,
      legalBusinessName: core.legalBusinessName ?? "Unknown",
      dbaName: core.dbaName ?? null,
      state: physAddr.stateOrProvinceCode ?? null,
      address: addrParts.join(", ") || null,
      pocName: govtPoc.firstName
        ? `${govtPoc.firstName} ${govtPoc.lastName ?? ""}`.trim()
        : null,
      pocEmail: govtPoc.electricAddress ?? govtPoc.email ?? null,
      pocPhone: govtPoc.telephoneNumber ?? null,
      entityStatus: status,
      socioEconomicCategories: socioFlags,
      naicsCodes,
      primaryNaics,
      registrationStart: core.registrationDate ? new Date(core.registrationDate) : null,
      registrationExpiration: core.expirationDate ?? core.registrationExpirationDate
        ? new Date(core.expirationDate ?? core.registrationExpirationDate) : null,
      capabilityStatement: null,
    };
  } catch {
    return null;
  }
}

export async function searchVendors(params: VendorSearchParams): Promise<NormalizedVendor[]> {
  const { naicsCode, state, setAsideType, keywords } = params;

  const apiKey = process.env.SAM_API_KEY;
  if (!apiKey) {
    logToDb("warn", "SAM_API_KEY not set — vendor search skipped");
    return [];
  }

  // Check cache
  const sqlite = getDb();
  try {
    const cacheRow = sqlite.query(
      `SELECT id, completedAt FROM VendorSearchRun
       WHERE naicsCode = ?1
         AND ((?2 IS NULL AND state IS NULL) OR state = ?2)
         AND ((?3 IS NULL AND setAsideType IS NULL) OR setAsideType = ?3)
       ORDER BY completedAt DESC LIMIT 1`
    ).get({ "1": naicsCode, "2": state ?? null, "3": setAsideType ?? null }) as any;

    if (cacheRow && Date.now() - new Date(cacheRow.completedAt).getTime() < CACHE_TTL_MS) {
      logToDb("info", `Cache hit for NAICS ${naicsCode}/${state ?? "*"}/${setAsideType ?? "*"}`);
      const vendorRows = state
        ? sqlite.query(
            `SELECT DISTINCT v.* FROM Vendor v JOIN VendorNaics vn ON vn.vendorId = v.id WHERE vn.naics = ? AND v.state = ? LIMIT 50`
          ).all(naicsCode, state) as any[]
        : sqlite.query(
            `SELECT DISTINCT v.* FROM Vendor v JOIN VendorNaics vn ON vn.vendorId = v.id WHERE vn.naics = ? LIMIT 50`
          ).all(naicsCode) as any[];

      const cached: NormalizedVendor[] = vendorRows.map((v: any) => {
        const certs = (sqlite.query(`SELECT type FROM VendorCertification WHERE vendorId = ?`).all(v.id) as any[]).map((c: any) => c.type);
        const naics = (sqlite.query(`SELECT naics, isPrimary FROM VendorNaics WHERE vendorId = ?`).all(v.id) as any[]);
        return {
          uei: v.uei, cageCode: v.cageCode, legalBusinessName: v.legalBusinessName,
          dbaName: v.dbaName, state: v.state, address: v.address,
          pocName: v.pocName, pocEmail: v.pocEmail, pocPhone: v.pocPhone,
          entityStatus: v.entityStatus ?? "Active",
          socioEconomicCategories: certs,
          naicsCodes: naics.map((n: any) => n.naics),
          primaryNaics: naics.find((n: any) => n.isPrimary)?.naics ?? null,
          registrationStart: v.registrationStart ? new Date(v.registrationStart) : null,
          registrationExpiration: v.registrationExpiration ? new Date(v.registrationExpiration) : null,
          capabilityStatement: v.capabilityStatement,
        };
      });
      sqlite.close();
      return cached;
    }
  } catch (e: any) {
    console.warn("[vendor-search] Cache check error:", e.message);
  }
  sqlite.close();

  // Build SAM.gov query — NO "limit" param (SAM.gov rejects it)
  const qParams = new URLSearchParams();
  qParams.set("api_key", apiKey);
  qParams.set("naicsCode", naicsCode);
  qParams.set("registrationStatus", "A");
  qParams.set("purposeOfRegistrationCode", "Z2");
  qParams.set("includeSections", "entityRegistration,coreData,assertions,pointsOfContact");
  if (state) qParams.set("physicalAddressProvinceOrStateCode", state);
  if (keywords) qParams.set("q", keywords);

  const url = `${SAM_BASE}?${qParams.toString()}`;

  try {
    logToDb("info", `Calling SAM.gov entities API`, { naicsCode, state, setAsideType });
    console.log(`[vendor-search] Fetching SAM.gov: naics=${naicsCode} state=${state ?? "*"}`);

    const resp = await fetch(url, { headers: { Accept: "application/json" } });

    if (!resp.ok) {
      const body = await resp.text();
      logToDb("error", `SAM.gov returned ${resp.status}`, { body: body.slice(0, 500) });
      console.error(`[vendor-search] SAM.gov ${resp.status}: ${body.slice(0, 200)}`);
      return [];
    }

    const json: any = await resp.json();
    const entities: any[] = (json.entityData ?? []).slice(0, MAX_RESULTS);
    const totalRecords = json.totalRecords ?? entities.length;

    console.log(`[vendor-search] SAM.gov returned ${totalRecords} total, processing ${entities.length}`);

    const vendors: NormalizedVendor[] = [];
    const db2 = getDb();

    for (const entity of entities) {
      const v = normalizeEntity(entity);
      if (!v) continue;

      if (setAsideType && setAsideType !== "Total Small Business" && setAsideType !== "Small Business") {
        if (!v.socioEconomicCategories.includes(setAsideType)) continue;
      }

      vendors.push(v);

      // Upsert vendor
      const existing = db2.query(`SELECT id FROM Vendor WHERE uei = ?`).get(v.uei) as any;
      const vendorId = existing?.id ?? createId();

      if (existing) {
        db2.run(
          `UPDATE Vendor SET cageCode=?, legalBusinessName=?, dbaName=?, state=?, address=?,
           pocName=?, pocEmail=?, pocPhone=?, entityStatus=?, registrationStart=?,
           registrationExpiration=?, lastUpdated=datetime('now'), rawSamData=? WHERE id=?`,
          [v.cageCode, v.legalBusinessName, v.dbaName, v.state, v.address,
           v.pocName, v.pocEmail, v.pocPhone, v.entityStatus,
           v.registrationStart?.toISOString() ?? null,
           v.registrationExpiration?.toISOString() ?? null,
           JSON.stringify(entity), vendorId]
        );
      } else {
        db2.run(
          `INSERT INTO Vendor (id, uei, cageCode, legalBusinessName, dbaName, state, address,
           pocName, pocEmail, pocPhone, entityStatus, registrationStart, registrationExpiration,
           capabilityStatement, rawSamData, lastUpdated, createdAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`,
          [vendorId, v.uei, v.cageCode, v.legalBusinessName, v.dbaName, v.state, v.address,
           v.pocName, v.pocEmail, v.pocPhone, v.entityStatus,
           v.registrationStart?.toISOString() ?? null,
           v.registrationExpiration?.toISOString() ?? null,
           v.capabilityStatement, JSON.stringify(entity)]
        );
      }

      // Sync NAICS codes
      const existingNaics = (db2.query(`SELECT naics FROM VendorNaics WHERE vendorId = ?`).all(vendorId) as any[]);
      const existingSet = new Set(existingNaics.map((n: any) => n.naics));
      for (const naics of v.naicsCodes) {
        if (!existingSet.has(naics)) {
          db2.run(`INSERT INTO VendorNaics (id, vendorId, naics, isPrimary) VALUES (?, ?, ?, ?)`,
            [createId(), vendorId, naics, naics === v.primaryNaics ? 1 : 0]);
        }
      }

      // Sync certifications
      db2.run(`DELETE FROM VendorCertification WHERE vendorId = ?`, [vendorId]);
      for (const cert of v.socioEconomicCategories) {
        db2.run(`INSERT INTO VendorCertification (id, vendorId, type) VALUES (?, ?, ?)`,
          [createId(), vendorId, cert]);
      }
    }

    // Save search run
    const runId = createId();
    db2.run(
      `INSERT INTO VendorSearchRun (id, naicsCode, state, setAsideType, keywords, vendorCount, completedAt)
       VALUES (?, ?, ?, ?, ?, ?, datetime('now'))`,
      [runId, naicsCode, state ?? null, setAsideType ?? null, keywords ?? null, vendors.length]
    );

    db2.close();
    logToDb("info", `Saved ${vendors.length} vendors for NAICS ${naicsCode}`, {}, runId);
    console.log(`[vendor-search] Done: ${vendors.length} vendors saved`);
    return vendors;
  } catch (err: any) {
    logToDb("error", `Vendor search failed: ${err.message}`);
    console.error(`[vendor-search] Error:`, err.message);
    return [];
  }
}
