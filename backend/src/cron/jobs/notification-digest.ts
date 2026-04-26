import { db } from "../../db";

export async function runNotificationDigest(): Promise<{ notificationsCreated: number }> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const [newOpps, highScoreOpps] = await Promise.all([
    db.opportunity.count({ where: { createdAt: { gte: since } } }),
    db.opportunity.count({ where: { aiScore: { gte: 80 } } }),
  ]);

  const totalPipelines = await db.proposalPipeline.count({ where: { status: "active" } });

  const message =
    `Daily Summary: ${newOpps} new opportunity${newOpps !== 1 ? "ies" : "y"} found in the last 24 hours. ` +
    `${highScoreOpps} high-score opportunities (80+) in the system. ` +
    `${totalPipelines} active proposal pipeline${totalPipelines !== 1 ? "s" : ""}.`;

  await db.notification.create({
    data: {
      title: "Daily Opportunity Digest",
      message,
      type: "opportunity",
      priority: "normal",
      metadata: JSON.stringify({
        newOpportunities: newOpps,
        highScoreOpportunities: highScoreOpps,
        activePipelines: totalPipelines,
        generatedAt: new Date().toISOString(),
      }),
    },
  });

  return { notificationsCreated: 1 };
}
