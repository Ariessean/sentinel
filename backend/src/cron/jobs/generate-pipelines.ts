import { db } from "../../db";

const STAGE_NAMES = [
  "Review",
  "Go/No-Go",
  "Compliance Matrix",
  "Past Performance",
  "Technical Response",
  "Pricing",
  "Final Review",
  "Submit",
] as const;

export async function runGeneratePipelines(): Promise<{ created: number }> {
  // Find high-score opportunities without a pipeline
  const highScoreOpps = await db.opportunity.findMany({
    where: {
      aiScore: { gte: 80 },
    },
  });

  let created = 0;

  for (const opp of highScoreOpps) {
    // Check if a pipeline already exists for this opportunity
    const existing = await db.proposalPipeline.findFirst({
      where: { opportunityId: opp.id },
    });
    if (existing) continue;

    // Create pipeline
    const pipeline = await db.proposalPipeline.create({
      data: {
        opportunityId: opp.id,
        title: `Pipeline: ${opp.title}`,
        status: "active",
        currentStage: "Review",
        aiScore: opp.aiScore,
        dueDate: opp.deadline,
      },
    });

    // Create 8 pipeline stages
    for (let i = 0; i < STAGE_NAMES.length; i++) {
      const stageName = STAGE_NAMES[i];
      const stageStatus = i === 0 ? "in_progress" : "pending";

      // Calculate stage due date spread across the deadline
      let dueDate: Date | null = null;
      if (opp.deadline) {
        const totalMs = opp.deadline.getTime() - Date.now();
        const stageMs = (totalMs / STAGE_NAMES.length) * (i + 1);
        dueDate = new Date(Date.now() + stageMs);
      }

      await db.pipelineStage.create({
        data: {
          pipelineId: pipeline.id,
          name: stageName as string,
          orderIndex: i,
          status: stageStatus,
          dueDate,
        },
      });
    }

    created++;
  }

  return { created };
}
