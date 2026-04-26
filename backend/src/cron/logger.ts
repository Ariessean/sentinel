import { db } from "../db";

export async function logAutomationRun(
  automationId: string,
  opts: {
    status: "success" | "failed";
    durationMs: number;
    result?: object;
    errorMessage?: string;
    triggeredBy?: string;
  }
): Promise<void> {
  await db.automationRun.create({
    data: {
      automationId,
      status: opts.status,
      completedAt: new Date(),
      durationMs: opts.durationMs,
      result: opts.result ? JSON.stringify(opts.result) : null,
      errorMessage: opts.errorMessage ?? null,
      triggeredBy: opts.triggeredBy ?? "cron",
    },
  });
  await db.automation.update({
    where: { id: automationId },
    data: {
      status: opts.status === "success" ? "idle" : "failed",
      lastRunAt: new Date(),
    },
  });
}
