import "@vibecodeapp/proxy"; // DO NOT REMOVE OTHERWISE VIBECODE PROXY WILL NOT WORK
import { Hono } from "hono";
import { cors } from "hono/cors";
import "./env";
import { sampleRouter } from "./routes/sample";
import { samRouter } from "./routes/sam";
import { automationsRouter } from "./routes/automations";
import { logger } from "hono/logger";
import { seedDatabase } from "./cron/seed";
import { actionsRouter } from "./routes/actions";
import { vendorsRouter } from "./routes/vendors";

const app = new Hono();

// CORS middleware - validates origin against allowlist
const allowed = [
  /^http:\/\/localhost(:\d+)?$/,
  /^http:\/\/127\.0\.0\.1(:\d+)?$/,
  /^https:\/\/[a-z0-9-]+\.dev\.vibecode\.run$/,
  /^https:\/\/[a-z0-9-]+\.vibecode\.run$/,
  /^https:\/\/[a-z0-9-]+\.vibecodeapp\.com$/,
  /^https:\/\/[a-z0-9-]+\.vibecodeapp\.io$/,
  /^https:\/\/[a-z0-9-]+\.vibecode\.app$/,
  /^https:\/\/vibecode\.app$/,
  /^https:\/\/[a-z0-9-]+\.vibecode\.dev$/,
  /^https:\/\/vibecode\.dev$/,
];

app.use(
  "*",
  cors({
    origin: (origin) => (origin && allowed.some((re) => re.test(origin)) ? origin : null),
    credentials: true,
  })
);

// Logging
app.use("*", logger());

// Health check endpoint
app.get("/health", (c) => c.json({ status: "ok" }));

// Routes
app.route("/api/sample", sampleRouter);
app.route("/api/sam", samRouter);
app.route("/api/actions", actionsRouter);

// Automation engine — main routes (GET /api/automations, POST /api/automations/run)
app.route("/api/automations", automationsRouter);

// Vendor Intelligence
app.route("/api/vendors", vendorsRouter);

// Opportunity → vendor matches shortcut (uses bun:sqlite for reliability)
app.get("/api/opportunities/:id/vendors", async (c) => {
  const opportunityId = c.req.param("id");
  try {
    const { Database } = await import("bun:sqlite");
    const sqlite = new Database(process.cwd() + "/dev.db", { readonly: true });

    const matches = sqlite.query(
      `SELECT m.*, v.uei, v.cageCode, v.legalBusinessName, v.dbaName, v.state, v.address,
              v.pocName, v.pocEmail, v.pocPhone, v.entityStatus, v.totalAwardedAmount,
              v.awardCount, v.lastAwardDate, v.registrationExpiration
       FROM OpportunityVendorMatch m JOIN Vendor v ON v.id = m.vendorId
       WHERE m.opportunityId = ? ORDER BY m.score DESC`
    ).all(opportunityId) as any[];

    const result = matches.map((m: any) => {
      const naicsCodes = (sqlite.query(`SELECT naics FROM VendorNaics WHERE vendorId = ?`).all(m.vendorId) as any[]).map((n: any) => n.naics);
      const certs = (sqlite.query(`SELECT type FROM VendorCertification WHERE vendorId = ?`).all(m.vendorId) as any[]).map((c2: any) => c2.type);
      const awards = sqlite.query(`SELECT * FROM VendorAward WHERE vendorId = ? ORDER BY awardDate DESC LIMIT 5`).all(m.vendorId) as any[];
      return {
        matchId: m.id,
        score: m.score,
        scoreBreakdown: m.scoreBreakdown ? JSON.parse(m.scoreBreakdown) : null,
        inTeamingList: Boolean(m.inTeamingList),
        createdAt: m.createdAt,
        vendor: {
          id: m.vendorId,
          uei: m.uei,
          cageCode: m.cageCode,
          legalBusinessName: m.legalBusinessName,
          dbaName: m.dbaName,
          state: m.state,
          address: m.address,
          pocName: m.pocName,
          pocEmail: m.pocEmail,
          pocPhone: m.pocPhone,
          entityStatus: m.entityStatus,
          totalAwardedAmount: m.totalAwardedAmount,
          awardCount: m.awardCount,
          lastAwardDate: m.lastAwardDate,
          naicsCodes,
          certifications: certs,
          recentAwards: awards,
        },
      };
    });

    sqlite.close();
    return c.json({ data: result });
  } catch (err: any) {
    console.error("[api/opportunities/:id/vendors] Error:", err.message);
    return c.json({ data: [] });
  }
});

// Automation runs — separate mount so /api/automation-runs works
app.get("/api/automation-runs", async (c) => {
  const { db } = await import("./db");
  const limitStr = c.req.query("limit");
  const automationId = c.req.query("automationId");
  const limit = limitStr ? Math.min(Number(limitStr), 100) : 20;
  const runs = await db.automationRun.findMany({
    where: automationId ? { automationId } : undefined,
    orderBy: { createdAt: "desc" },
    take: limit,
    include: { automation: { select: { name: true, slug: true } } },
  });
  return c.json({ data: runs });
});

// Agent loops
app.get("/api/agents/loops", async (c) => {
  const { db } = await import("./db");
  const loops = await db.agentLoop.findMany({ orderBy: { agentName: "asc" } });
  return c.json({ data: loops });
});
app.post("/api/agents/loops/start", async (c) => {
  const { db } = await import("./db");
  const body = await c.req.json<{ agentName: string }>();
  const loop = await db.agentLoop.findUnique({ where: { agentName: body.agentName } });
  if (!loop) return c.json({ error: { message: "Not found", code: "NOT_FOUND" } }, 404);
  const nextRunAt = new Date(Date.now() + loop.intervalMinutes * 60 * 1000);
  await db.agentLoop.update({ where: { agentName: body.agentName }, data: { status: "running", nextRunAt } });
  return c.json({ data: { success: true } });
});
app.post("/api/agents/loops/stop", async (c) => {
  const { db } = await import("./db");
  const body = await c.req.json<{ agentName: string }>();
  const loop = await db.agentLoop.findUnique({ where: { agentName: body.agentName } });
  if (!loop) return c.json({ error: { message: "Not found", code: "NOT_FOUND" } }, 404);
  await db.agentLoop.update({ where: { agentName: body.agentName }, data: { status: "stopped", nextRunAt: null } });
  return c.json({ data: { success: true } });
});

// System health
app.get("/api/system-health", async (c) => {
  const { db } = await import("./db");
  const health = await db.systemHealth.findMany({ orderBy: { serviceName: "asc" } });
  return c.json({ data: health });
});

// Notifications
app.get("/api/notifications", async (c) => {
  const { db } = await import("./db");
  const userId = c.req.query("userId");
  const limitStr = c.req.query("limit");
  const limit = limitStr ? Math.min(Number(limitStr), 100) : 50;
  const notifications = await db.notification.findMany({
    where: userId ? { userId } : undefined,
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return c.json({ data: notifications });
});
app.post("/api/notifications/read", async (c) => {
  const { db } = await import("./db");
  const body = await c.req.json<{ id?: string; all?: boolean }>();
  if (body.all) {
    await db.notification.updateMany({ data: { read: true } });
  } else if (body.id) {
    await db.notification.update({ where: { id: body.id }, data: { read: true } });
  }
  return c.json({ data: { success: true } });
});

// Opportunities — returns in frontend-compatible shape with full SAM.gov detail
// Uses bun:sqlite directly for rock-solid reliability (Prisma LibSQL adapter is flaky with raw queries)
app.get("/api/opportunities", async (c) => {
  try {
    const { Database } = await import("bun:sqlite");
    const dbPath = process.cwd() + "/dev.db";
    const sqlite = new Database(dbPath, { readonly: true });

    const limitStr = c.req.query("limit");
    const limit = limitStr ? Math.min(Number(limitStr), 500) : 500;

    const rows = sqlite.query(
      "SELECT * FROM Opportunity ORDER BY createdAt DESC LIMIT ?"
    ).all(limit) as any[];

    sqlite.close();

    const opportunities = rows.map((r: any) => {
      let raw: Record<string, any> = {};
      try { if (r.rawData) raw = JSON.parse(r.rawData); } catch {}

      // Parse JSON columns
      let contacts: any[] = [];
      try { if (r.contactsJson) contacts = JSON.parse(r.contactsJson); } catch {}
      if (!contacts.length && raw.pointOfContact) contacts = raw.pointOfContact;

      let attachments: string[] = [];
      try { if (r.attachmentsJson) attachments = JSON.parse(r.attachmentsJson); } catch {}
      if (!attachments.length && raw.resourceLinks) attachments = raw.resourceLinks;

      let officeAddress: any = null;
      try { if (r.officeAddress) officeAddress = JSON.parse(r.officeAddress); } catch {}
      if (!officeAddress && raw.officeAddress) officeAddress = raw.officeAddress;

      return {
        id: r.id,
        solicitation_number: r.externalId ?? "",
        title: r.title,
        department: r.agency,
        sub_tier: r.subTier ?? null,
        full_parent_path: r.fullParentPath ?? raw.fullParentPathName ?? null,
        estimated_value: r.ceilingValue ?? 0,
        response_deadline: r.deadline ? new Date(r.deadline).toISOString() : "",
        posted_date: r.postedDate ?? raw.postedDate ?? null,
        type_of_set_aside: r.setAside ?? null,
        set_aside_description: r.setAsideDescription ?? raw.typeOfSetAsideDescription ?? null,
        naics_code: r.naicsCode ?? null,
        classification_code: r.classificationCode ?? raw.classificationCode ?? null,
        state: r.state ?? null,
        place_of_performance: r.location ?? null,
        place_of_performance_detail: raw.placeOfPerformance ?? null,
        description_text: r.description ?? raw.description ?? null,
        notice_type: r.noticeType ?? raw.type ?? null,
        sam_link: r.samLink ?? raw.uiLink ?? null,
        archive_date: r.archiveDate ?? raw.archiveDate ?? null,
        active: r.status === "open",
        ai_score: r.aiScore ?? null,
        contacts,
        attachments,
        office_address: officeAddress,
        created_at: r.createdAt,
        updated_at: r.updatedAt,
      };
    });

    return c.json({ data: opportunities });
  } catch (err: any) {
    console.error("[api/opportunities] Error:", err.message, err.stack);
    return c.json({ error: err.message, stack: err.stack?.split("\n").slice(0, 5) }, 500);
  }
});

// Proposal pipelines
app.get("/api/pipelines", async (c) => {
  const { db } = await import("./db");
  const pipelines = await db.proposalPipeline.findMany({
    orderBy: { createdAt: "desc" },
    include: { stages: { orderBy: { orderIndex: "asc" } } },
  });
  return c.json({ data: pipelines });
});

const port = Number(process.env.PORT) || 3000;

// Seed database on startup (idempotent — only runs if automation count is 0)
seedDatabase().catch((err) => {
  console.error("[seed] Error during database seed:", err);
});

// Run Supabase DDL migrations on startup (idempotent — skips if tables exist)
import("./lib/supabase-migrate").then(({ runEmailTablesMigration }) => {
  runEmailTablesMigration().catch((err) => {
    console.error("[migrate] Migration error:", err);
  });
});

export default {
  port,
  fetch: app.fetch,
};
