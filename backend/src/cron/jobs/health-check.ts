import { db } from "../../db";
import { AUTOMATION_REGISTRY } from "../registry";

export async function runHealthCheck(): Promise<{ checked: number; degraded: number }> {
  const now = new Date();
  let checked = 0;
  let degraded = 0;

  for (const def of AUTOMATION_REGISTRY) {
    const automation = await db.automation.findUnique({ where: { slug: def.slug } });

    let status: "healthy" | "degraded" | "unknown" = "unknown";
    let details: object;

    if (!automation) {
      status = "unknown";
      details = { reason: "Automation not found in database" };
    } else if (!automation.lastRunAt) {
      status = "degraded";
      degraded++;
      details = { reason: "Never run", lastRunAt: null };
    } else {
      const lastRunMs = now.getTime() - automation.lastRunAt.getTime();
      const expectedIntervalMs = def.intervalMinutes * 60 * 1000;
      const threshold = expectedIntervalMs * 2;

      if (lastRunMs > threshold) {
        status = "degraded";
        degraded++;
        details = {
          reason: "Last run exceeds 2x expected interval",
          lastRunAt: automation.lastRunAt.toISOString(),
          minutesSinceLastRun: Math.floor(lastRunMs / 60000),
          expectedIntervalMinutes: def.intervalMinutes,
        };
      } else {
        status = "healthy";
        details = {
          lastRunAt: automation.lastRunAt.toISOString(),
          minutesSinceLastRun: Math.floor(lastRunMs / 60000),
          expectedIntervalMinutes: def.intervalMinutes,
        };
      }
    }

    await db.systemHealth.upsert({
      where: { serviceName: def.slug },
      update: {
        status,
        lastCheckedAt: now,
        details: JSON.stringify(details),
      },
      create: {
        serviceName: def.slug,
        status,
        lastCheckedAt: now,
        details: JSON.stringify(details),
      },
    });

    checked++;
  }

  return { checked, degraded };
}
