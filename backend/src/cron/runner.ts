import { db } from "../db";
import { logAutomationRun } from "./logger";
import { runSamScan } from "./jobs/sam-scan";
import { runScoreOpportunities } from "./jobs/score-opportunities";
import { runGeneratePipelines } from "./jobs/generate-pipelines";
import { runNotificationDigest } from "./jobs/notification-digest";
import { runDeadlineWatcher } from "./jobs/deadline-watcher";
import { runHealthCheck } from "./jobs/health-check";
import { runVendorIntelligence } from "./jobs/vendor-intelligence";

type JobResult = Record<string, unknown>;

const JOB_MAP: Record<string, () => Promise<JobResult>> = {
  "daily-sam-scan": runSamScan,
  "score-opportunities": runScoreOpportunities,
  "generate-proposal-pipelines": runGeneratePipelines,
  "notification-digest": runNotificationDigest,
  "deadline-watcher": runDeadlineWatcher,
  "automation-health-check": runHealthCheck,
  "vendor-intelligence": runVendorIntelligence,
};

export async function runAutomation(
  slug: string,
  triggeredBy: string
): Promise<{ runId: string; success: boolean; result?: JobResult; error?: string }> {
  const automation = await db.automation.findUnique({ where: { slug } });
  if (!automation) {
    throw new Error(`Automation with slug "${slug}" not found`);
  }

  // Set status to running
  await db.automation.update({
    where: { id: automation.id },
    data: { status: "running" },
  });

  // Create a run record with status "running"
  const run = await db.automationRun.create({
    data: {
      automationId: automation.id,
      status: "running",
      triggeredBy,
    },
  });

  const startTime = Date.now();
  const jobFn = JOB_MAP[slug];

  if (!jobFn) {
    const durationMs = Date.now() - startTime;
    await logAutomationRun(automation.id, {
      status: "failed",
      durationMs,
      errorMessage: `No job implementation found for slug "${slug}"`,
      triggeredBy,
    });
    await db.automationRun.update({
      where: { id: run.id },
      data: { status: "failed", completedAt: new Date(), durationMs },
    });
    return { runId: run.id, success: false, error: `No job implementation for "${slug}"` };
  }

  try {
    const result = await jobFn();
    const durationMs = Date.now() - startTime;

    await logAutomationRun(automation.id, {
      status: "success",
      durationMs,
      result,
      triggeredBy,
    });
    await db.automationRun.update({
      where: { id: run.id },
      data: {
        status: "success",
        completedAt: new Date(),
        durationMs,
        result: JSON.stringify(result),
      },
    });

    return { runId: run.id, success: true, result };
  } catch (err: unknown) {
    const durationMs = Date.now() - startTime;
    const errorMessage = err instanceof Error ? err.message : String(err);

    await logAutomationRun(automation.id, {
      status: "failed",
      durationMs,
      errorMessage,
      triggeredBy,
    });
    await db.automationRun.update({
      where: { id: run.id },
      data: {
        status: "failed",
        completedAt: new Date(),
        durationMs,
        errorMessage,
      },
    });

    return { runId: run.id, success: false, error: errorMessage };
  }
}
