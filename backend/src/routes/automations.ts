import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { db } from "../db";
import { runAutomation } from "../cron/runner";
import { AGENT_LOOP_REGISTRY } from "../cron/registry";

const automationsRouter = new Hono();

// GET /api/automations — all automations with latest run status
automationsRouter.get("/", async (c) => {
  const automations = await db.automation.findMany({
    orderBy: { name: "asc" },
    include: {
      runs: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });
  return c.json({ data: automations });
});

// POST /api/automations/run — manually trigger an automation
automationsRouter.post(
  "/run",
  zValidator("json", z.object({ slug: z.string() })),
  async (c) => {
    const { slug } = c.req.valid("json");
    try {
      const result = await runAutomation(slug, "manual");
      return c.json({ data: { success: result.success, runId: result.runId } });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Unknown error";
      return c.json({ error: { message, code: "RUN_FAILED" } }, 400);
    }
  }
);

// GET /api/automation-runs — recent runs
automationsRouter.get("/runs", async (c) => {
  const limitStr = c.req.query("limit");
  const automationId = c.req.query("automationId");
  const limit = limitStr ? Math.min(Number(limitStr), 100) : 20;

  const runs = await db.automationRun.findMany({
    where: automationId ? { automationId } : undefined,
    orderBy: { createdAt: "desc" },
    take: limit,
    include: {
      automation: { select: { name: true, slug: true } },
    },
  });
  return c.json({ data: runs });
});

// GET /api/agents/loops — all agent loops
automationsRouter.get("/agent-loops", async (c) => {
  const loops = await db.agentLoop.findMany({
    orderBy: { agentName: "asc" },
  });
  return c.json({ data: loops });
});

// POST /api/agents/loops/start — start an agent loop
automationsRouter.post(
  "/agent-loops/start",
  zValidator("json", z.object({ agentName: z.string() })),
  async (c) => {
    const { agentName } = c.req.valid("json");
    const loop = await db.agentLoop.findUnique({ where: { agentName } });
    if (!loop) {
      return c.json({ error: { message: "Agent loop not found", code: "NOT_FOUND" } }, 404);
    }
    const nextRunAt = new Date(Date.now() + loop.intervalMinutes * 60 * 1000);
    await db.agentLoop.update({
      where: { agentName },
      data: { status: "running", nextRunAt },
    });
    return c.json({ data: { success: true } });
  }
);

// POST /api/agents/loops/stop — stop an agent loop
automationsRouter.post(
  "/agent-loops/stop",
  zValidator("json", z.object({ agentName: z.string() })),
  async (c) => {
    const { agentName } = c.req.valid("json");
    const loop = await db.agentLoop.findUnique({ where: { agentName } });
    if (!loop) {
      return c.json({ error: { message: "Agent loop not found", code: "NOT_FOUND" } }, 404);
    }
    await db.agentLoop.update({
      where: { agentName },
      data: { status: "stopped", nextRunAt: null },
    });
    return c.json({ data: { success: true } });
  }
);

// GET /api/system-health — all health records
automationsRouter.get("/system-health", async (c) => {
  const health = await db.systemHealth.findMany({
    orderBy: { serviceName: "asc" },
  });
  return c.json({ data: health });
});

// GET /api/notifications — paginated notifications
automationsRouter.get("/notifications", async (c) => {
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

// POST /api/notifications/read — mark notifications as read
automationsRouter.post(
  "/notifications/read",
  zValidator("json", z.object({ id: z.string().optional(), all: z.boolean().optional() })),
  async (c) => {
    const { id, all } = c.req.valid("json");
    if (all) {
      await db.notification.updateMany({ data: { read: true } });
    } else if (id) {
      await db.notification.update({ where: { id }, data: { read: true } });
    }
    return c.json({ data: { success: true } });
  }
);

// GET /api/opportunities — all opportunities
automationsRouter.get("/opportunities", async (c) => {
  const limitStr = c.req.query("limit");
  const limit = limitStr ? Math.min(Number(limitStr), 100) : 50;

  const opportunities = await db.opportunity.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return c.json({ data: opportunities });
});

// GET /api/pipelines — all proposal pipelines with stages
automationsRouter.get("/pipelines", async (c) => {
  const pipelines = await db.proposalPipeline.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      stages: { orderBy: { orderIndex: "asc" } },
    },
  });
  return c.json({ data: pipelines });
});

export { automationsRouter };
