import { db } from "../../db";

function computeScore(opportunity: {
  ceilingValue: number | null;
  setAside: string | null;
  naicsCode: string | null;
  deadline: Date | null;
}): { score: number; reasoning: string } {
  let score = 40;
  const reasons: string[] = [];

  // Value weighting (0-25 points)
  if (opportunity.ceilingValue) {
    if (opportunity.ceilingValue >= 5_000_000) {
      score += 25;
      reasons.push("High ceiling value ($5M+)");
    } else if (opportunity.ceilingValue >= 1_000_000) {
      score += 15;
      reasons.push("Mid-range ceiling value ($1M+)");
    } else {
      score += 5;
      reasons.push("Lower ceiling value");
    }
  }

  // Set-aside alignment (0-15 points)
  if (opportunity.setAside) {
    if (["Small Business", "Total Small Business"].includes(opportunity.setAside)) {
      score += 15;
      reasons.push("Small business set-aside alignment");
    } else if (["8(a)", "SDVOSB", "WOSB", "HUBZone"].includes(opportunity.setAside)) {
      score += 10;
      reasons.push("Socioeconomic set-aside preference");
    }
  } else {
    score += 5;
    reasons.push("Full and open competition");
  }

  // NAICS code familiarity (0-10 points)
  const techNaics = ["541511", "541512", "541519", "518210"];
  if (opportunity.naicsCode && techNaics.includes(opportunity.naicsCode)) {
    score += 10;
    reasons.push("Core tech NAICS alignment");
  } else if (opportunity.naicsCode) {
    score += 5;
    reasons.push("Adjacent NAICS code");
  }

  // Deadline urgency bonus (0-5 points)
  if (opportunity.deadline) {
    const daysUntil = Math.ceil(
      (opportunity.deadline.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    );
    if (daysUntil > 30) {
      score += 5;
      reasons.push("Sufficient time to respond");
    } else if (daysUntil > 14) {
      score += 2;
      reasons.push("Moderate timeline");
    }
  }

  // Cap at 95
  score = Math.min(score, 95);

  return {
    score,
    reasoning: reasons.join("; "),
  };
}

export async function runScoreOpportunities(): Promise<{ scored: number }> {
  const unscored = await db.opportunity.findMany({
    where: { aiScore: null },
  });

  let scored = 0;
  for (const opp of unscored) {
    const { score, reasoning } = computeScore(opp);
    await db.opportunity.update({
      where: { id: opp.id },
      data: {
        aiScore: score,
        scoreReasoning: reasoning,
      },
    });
    scored++;
  }

  return { scored };
}
