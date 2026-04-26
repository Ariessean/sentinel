/**
 * vendor-scoring.ts
 * Scores vendors 0–100 against an opportunity's requirements.
 *
 * Scoring breakdown:
 *   +20  Active SAM registration
 *   +20  NAICS code match
 *   +20  Set-aside eligibility match
 *   +10  Same state / target geography
 *   +20  Prior federal awards in same NAICS (USAspending history)
 *   +10  Recent award activity within last 5 years
 */

import type { NormalizedVendor } from "./vendor-search";
import type { VendorAwardHistory } from "./usaspending";

export interface ScoreBreakdown {
  activeSam: number;
  naicsMatch: number;
  setAsideMatch: number;
  geoMatch: number;
  priorAwards: number;
  recentActivity: number;
  total: number;
}

export interface ScoredVendor {
  vendor: NormalizedVendor;
  history: VendorAwardHistory;
  score: number;
  breakdown: ScoreBreakdown;
}

const FIVE_YEARS_MS = 5 * 365 * 24 * 60 * 60 * 1000;

export function scoreVendor(
  vendor: NormalizedVendor,
  history: VendorAwardHistory,
  targetNaics: string,
  targetState: string | null | undefined,
  targetSetAside: string | null | undefined,
): ScoredVendor {
  const breakdown: ScoreBreakdown = {
    activeSam: 0,
    naicsMatch: 0,
    setAsideMatch: 0,
    geoMatch: 0,
    priorAwards: 0,
    recentActivity: 0,
    total: 0,
  };

  // +20 Active SAM registration
  if (vendor.entityStatus === "Active") {
    breakdown.activeSam = 20;
  }

  // +20 NAICS match
  if (vendor.naicsCodes.includes(targetNaics)) {
    breakdown.naicsMatch = 20;
  } else if (vendor.primaryNaics?.startsWith(targetNaics.slice(0, 4))) {
    breakdown.naicsMatch = 10;
  }

  // +20 Set-aside match
  if (targetSetAside) {
    const certs = vendor.socioEconomicCategories;
    if (certs.includes(targetSetAside)) {
      breakdown.setAsideMatch = 20;
    } else if (
      (targetSetAside === "Small Business" || targetSetAside === "Total Small Business") &&
      (certs.includes("SDVOSB") || certs.includes("VOSB") || certs.includes("WOSB") ||
       certs.includes("HUBZone") || certs.includes("8(a)") || certs.includes("Small Business"))
    ) {
      breakdown.setAsideMatch = 20;
    }
  } else {
    // No set-aside requirement — give partial credit for being registered
    breakdown.setAsideMatch = 10;
  }

  // +10 Same state / target geography
  if (targetState && vendor.state) {
    if (vendor.state.toUpperCase() === targetState.toUpperCase()) {
      breakdown.geoMatch = 10;
    }
  } else if (!targetState) {
    // No geo requirement — give half credit
    breakdown.geoMatch = 5;
  }

  // +20 Prior federal awards in same NAICS
  const naicsAwards = history.awards.filter(
    (a) => !targetNaics || a.naicsCode === targetNaics,
  );
  if (naicsAwards.length >= 5) {
    breakdown.priorAwards = 20;
  } else if (naicsAwards.length >= 2) {
    breakdown.priorAwards = 15;
  } else if (naicsAwards.length >= 1) {
    breakdown.priorAwards = 10;
  } else if (history.awardCount > 0) {
    // Has awards but in different NAICS
    breakdown.priorAwards = 5;
  }

  // +10 Recent award activity within last 5 years
  if (history.mostRecentAward) {
    const recentDate = new Date(history.mostRecentAward);
    const age = Date.now() - recentDate.getTime();
    if (age < FIVE_YEARS_MS) {
      if (age < 365 * 24 * 60 * 60 * 1000) {
        // Within last year
        breakdown.recentActivity = 10;
      } else if (age < 2 * 365 * 24 * 60 * 60 * 1000) {
        breakdown.recentActivity = 7;
      } else {
        breakdown.recentActivity = 4;
      }
    }
  }

  breakdown.total = Math.min(
    100,
    breakdown.activeSam +
      breakdown.naicsMatch +
      breakdown.setAsideMatch +
      breakdown.geoMatch +
      breakdown.priorAwards +
      breakdown.recentActivity,
  );

  return { vendor, history, score: breakdown.total, breakdown };
}
