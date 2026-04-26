import { db } from "../../db";

export async function runDeadlineWatcher(): Promise<{ alertsCreated: number }> {
  const now = new Date();
  const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const upcoming = await db.opportunity.findMany({
    where: {
      deadline: {
        gte: now,
        lte: in7Days,
      },
      status: "open",
    },
  });

  let alertsCreated = 0;

  for (const opp of upcoming) {
    if (!opp.deadline) continue;

    const hoursUntil = (opp.deadline.getTime() - now.getTime()) / (1000 * 60 * 60);
    const daysUntil = Math.ceil(hoursUntil / 24);

    let priority: "urgent" | "high" | "normal";
    let urgencyLabel: string;

    if (hoursUntil <= 24) {
      priority = "urgent";
      urgencyLabel = "less than 24 hours";
    } else if (hoursUntil <= 72) {
      priority = "high";
      urgencyLabel = `${daysUntil} days`;
    } else {
      priority = "normal";
      urgencyLabel = `${daysUntil} days`;
    }

    // Avoid duplicate notifications — check if one was already created recently
    const recentAlert = await db.notification.findFirst({
      where: {
        type: "opportunity",
        metadata: { contains: opp.id },
        createdAt: { gte: new Date(now.getTime() - 12 * 60 * 60 * 1000) },
      },
    });

    if (recentAlert) continue;

    await db.notification.create({
      data: {
        title: `Deadline Alert: ${opp.title}`,
        message: `Proposal deadline for "${opp.title}" (${opp.agency}) is in ${urgencyLabel}. Submission due: ${opp.deadline.toLocaleDateString()}.`,
        type: "opportunity",
        priority,
        metadata: JSON.stringify({
          opportunityId: opp.id,
          agency: opp.agency,
          deadline: opp.deadline.toISOString(),
          daysUntil,
        }),
      },
    });

    alertsCreated++;
  }

  return { alertsCreated };
}
