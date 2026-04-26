/**
 * vendor-intelligence.ts
 * Cron job: for each open opportunity with a NAICS code, run vendor search + scoring.
 * Runs automatically after SAM scan to populate teaming candidate lists.
 */

import { db } from "../../db";
import { searchVendors } from "../../lib/vendor-search";
import { getVendorAwardHistory } from "../../lib/usaspending";
import { scoreVendor } from "../../lib/vendor-scoring";

const MAX_OPPS_PER_RUN = 10;

export async function runVendorIntelligence(): Promise<{
  processed: number;
  totalVendors: number;
  errors: string[];
}> {
  const errors: string[] = [];
  let processed = 0;
  let totalVendors = 0;

  if (!process.env.SAM_API_KEY) {
    return { processed: 0, totalVendors: 0, errors: ["SAM_API_KEY not configured"] };
  }

  // Get open high-scoring opportunities that haven't been searched yet or are stale
  const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);

  const opportunities = await db.opportunity.findMany({
    where: {
      status: "open",
      naicsCode: { not: null },
      aiScore: { gte: 60 },
    },
    orderBy: { aiScore: "desc" },
    take: MAX_OPPS_PER_RUN,
  });

  for (const opp of opportunities) {
    if (!opp.naicsCode) continue;

    // Check if we already have fresh vendor matches for this opportunity
    const existingMatches = await db.opportunityVendorMatch.count({
      where: {
        opportunityId: opp.id,
        createdAt: { gte: twoDaysAgo },
      },
    });

    if (existingMatches >= 5) {
      console.log(`[vendor-intelligence] Skipping ${opp.id} — already has fresh matches`);
      continue;
    }

    try {
      console.log(`[vendor-intelligence] Processing opportunity: ${opp.title.slice(0, 60)}`);

      const vendors = await searchVendors({
        naicsCode: opp.naicsCode,
        state: opp.state ?? undefined,
        setAsideType: opp.setAside ?? undefined,
      });

      for (const vendor of vendors) {
        const history = await getVendorAwardHistory(vendor.uei, opp.naicsCode, opp.state ?? undefined);
        const result = scoreVendor(vendor, history, opp.naicsCode!, opp.state, opp.setAside);

        const vendorRow = await db.vendor.findUnique({ where: { uei: vendor.uei } });
        if (!vendorRow) continue;

        // Update award stats
        await db.vendor.update({
          where: { id: vendorRow.id },
          data: {
            totalAwardedAmount: history.totalAwardedAmount,
            awardCount: history.awardCount,
            lastAwardDate: history.mostRecentAward ? new Date(history.mostRecentAward) : null,
          },
        });

        // Upsert match
        await db.opportunityVendorMatch.upsert({
          where: { opportunityId_vendorId: { opportunityId: opp.id, vendorId: vendorRow.id } },
          update: {
            score: result.score,
            scoreBreakdown: JSON.stringify(result.breakdown),
          },
          create: {
            opportunityId: opp.id,
            vendorId: vendorRow.id,
            score: result.score,
            scoreBreakdown: JSON.stringify(result.breakdown),
          },
        });

        totalVendors++;
      }

      processed++;
    } catch (err: any) {
      console.error(`[vendor-intelligence] Error for opp ${opp.id}:`, err.message);
      errors.push(`${opp.id}: ${err.message}`);
    }
  }

  console.log(`[vendor-intelligence] Done: ${processed} opps processed, ${totalVendors} vendors enriched`);
  return { processed, totalVendors, errors };
}
