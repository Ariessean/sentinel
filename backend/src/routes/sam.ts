import { Hono } from "hono";

const samRouter = new Hono();
const SAM_BASE = "https://api.sam.gov";

function injectApiKey(params: URLSearchParams): void {
  if (!params.has("api_key")) {
    const key = process.env.SAM_API_KEY;
    if (key) params.set("api_key", key);
  }
}

// ── Opportunities Search ──
samRouter.get("/opportunities", async (c) => {
  const params = new URLSearchParams();
  const query = c.req.query();

  // All supported SAM.gov v2 search params
  const allowed = [
    "title", "limit", "offset", "postedFrom", "postedTo",
    "ptype", "ncode", "naics", "deptname", "noticeid",
    "typeOfSetAside", "typeOfSetAsideDescription",
    "solnum", "state", "zip",
    "organizationId", "rdmBased", "api_key",
  ];
  for (const key of allowed) {
    if (query[key]) {
      // Map 'naics' to 'ncode' (SAM v2 uses ncode)
      const mapped = key === "naics" ? "ncode" : key;
      params.set(mapped, query[key]);
    }
  }

  // Map 'q' to 'title' — SAM.gov v2 'q' param is unreliable,
  // but 'title' does proper partial matching
  if (query["q"] && !params.has("title")) {
    params.set("title", query["q"]);
  }

  if (!params.has("limit")) params.set("limit", "25");

  // Default date range: last 90 days
  if (!params.has("postedFrom") || !params.has("postedTo")) {
    const now = new Date();
    const from = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    const fmt = (d: Date) =>
      `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}/${d.getFullYear()}`;
    if (!params.has("postedFrom")) params.set("postedFrom", fmt(from));
    if (!params.has("postedTo")) params.set("postedTo", fmt(now));
  }

  injectApiKey(params);
  const url = `${SAM_BASE}/opportunities/v2/search?${params.toString()}`;

  try {
    const resp = await fetch(url, { headers: { Accept: "application/json" } });
    const data = await resp.json();
    return c.json({
      data,
      _meta: { source: "sam.gov", endpoint: "opportunities/v2/search", status: resp.status },
    });
  } catch (err: any) {
    return c.json({ error: "Failed to fetch from SAM.gov", detail: err.message }, 502);
  }
});

// ── Entity / Vendor Search ──
samRouter.get("/entities", async (c) => {
  const params = new URLSearchParams();
  const query = c.req.query();

  const allowed = [
    "q", "ueiSAM", "cageCode", "primaryNaics", "legalBusinessName",
    "physicalAddressProvinceOrStateCode", "registrationStatus",
    "purposeOfRegistrationCode", "includeSections", "api_key",
  ];
  for (const key of allowed) {
    if (query[key]) params.set(key, query[key]);
  }
  injectApiKey(params);

  const url = `${SAM_BASE}/entity-information/v3/entities?${params.toString()}`;

  try {
    const resp = await fetch(url, { headers: { Accept: "application/json" } });
    const data = await resp.json();
    return c.json({
      data,
      _meta: { source: "sam.gov", endpoint: "entity-information/v3/entities", status: resp.status },
    });
  } catch (err: any) {
    return c.json({ error: "Failed to fetch from SAM.gov", detail: err.message }, 502);
  }
});

// ── Exclusions Search ──
samRouter.get("/exclusions", async (c) => {
  const params = new URLSearchParams();
  const query = c.req.query();

  const allowed = ["q", "cageCode", "ueiSAM", "excludingAgencyCode", "api_key"];
  for (const key of allowed) {
    if (query[key]) params.set(key, query[key]);
  }
  injectApiKey(params);

  const url = `${SAM_BASE}/exclusions/v1/exclusions?${params.toString()}`;

  try {
    const resp = await fetch(url, { headers: { Accept: "application/json" } });
    const data = await resp.json();
    return c.json({
      data,
      _meta: { source: "sam.gov", endpoint: "exclusions/v1/exclusions", status: resp.status },
    });
  } catch (err: any) {
    return c.json({ error: "Failed to fetch from SAM.gov", detail: err.message }, 502);
  }
});

// ── Federal Hierarchy ──
samRouter.get("/orgs", async (c) => {
  const params = new URLSearchParams();
  const query = c.req.query();

  const allowed = ["q", "level", "limit", "api_key"];
  for (const key of allowed) {
    if (query[key]) params.set(key, query[key]);
  }
  if (!params.has("limit")) params.set("limit", "20");
  injectApiKey(params);

  const url = `${SAM_BASE}/federalorganizations/v1/orgs?${params.toString()}`;

  try {
    const resp = await fetch(url, { headers: { Accept: "application/json" } });
    const data = await resp.json();
    return c.json({
      data,
      _meta: { source: "sam.gov", endpoint: "federalorganizations/v1/orgs", status: resp.status },
    });
  } catch (err: any) {
    return c.json({ error: "Failed to fetch from SAM.gov", detail: err.message }, 502);
  }
});

// ── Generic proxy ──
samRouter.get("/proxy", async (c) => {
  let targetUrl = c.req.query("url");
  if (!targetUrl || !targetUrl.startsWith("https://api.sam.gov")) {
    return c.json({ error: "url param required and must be an api.sam.gov URL" }, 400);
  }
  const key = process.env.SAM_API_KEY;
  if (key && !targetUrl.includes("api_key=")) {
    targetUrl += (targetUrl.includes("?") ? "&" : "?") + `api_key=${key}`;
  }
  try {
    const resp = await fetch(targetUrl, { headers: { Accept: "application/json" } });
    const data = (await resp.json()) as Record<string, unknown>;
    return c.json(data);
  } catch (err: any) {
    return c.json({ error: "Proxy fetch failed", detail: err.message }, 502);
  }
});

export { samRouter };
