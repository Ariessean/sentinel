/**
 * usaspending.ts
 * Queries USAspending.gov API for vendor award history.
 * No API key required. Rate-limited with delays.
 */

const BASE = process.env.USASPENDING_API_BASE ?? "https://api.usaspending.gov";
const INTER_REQUEST_DELAY_MS = 300;

export interface VendorAwardHistory {
  totalAwardedAmount: number;
  awardCount: number;
  largestAward: number;
  mostRecentAward: string | null;
  agenciesWorkedWith: string[];
  awards: AwardRecord[];
}

export interface AwardRecord {
  awardId: string | null;
  description: string | null;
  awardAmount: number;
  awardDate: string | null;
  naicsCode: string | null;
  agencyName: string | null;
  placeOfPerformance: string | null;
}

async function delay(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function postJson(path: string, body: object): Promise<any> {
  const resp = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
  if (!resp.ok) throw new Error(`USAspending ${path} returned ${resp.status}`);
  return resp.json();
}

export async function getVendorAwardHistory(
  uei: string,
  naicsCode?: string,
  state?: string,
): Promise<VendorAwardHistory> {
  await delay(INTER_REQUEST_DELAY_MS);

  const fiveYearsAgo = new Date();
  fiveYearsAgo.setFullYear(fiveYearsAgo.getFullYear() - 5);
  const dateStart = fiveYearsAgo.toISOString().split("T")[0];

  const filters: Record<string, any> = {
    recipient_search_text: [uei],
    award_type_codes: ["A", "B", "C", "D", "IDV_A", "IDV_B", "IDV_B_A", "IDV_B_B", "IDV_B_C", "IDV_C", "IDV_D", "IDV_E"],
    time_period: [{ start_date: dateStart, end_date: new Date().toISOString().split("T")[0] }],
  };

  if (naicsCode) filters.naics_codes = { require: [naicsCode] };
  if (state) filters.place_of_performance_locations = [{ country: "USA", state }];

  try {
    const result = await postJson("/api/v2/search/spending_by_award/", {
      filters,
      fields: [
        "Award ID",
        "Recipient Name",
        "Award Amount",
        "Start Date",
        "Awarding Agency",
        "Description",
        "Place of Performance State Code",
        "NAICS Code",
        "generated_internal_id",
      ],
      sort: "Award Amount",
      order: "desc",
      limit: 20,
      page: 1,
      subawards: false,
    });

    const awards: AwardRecord[] = (result.results ?? []).map((r: any) => ({
      awardId: r["Award ID"] ?? r.generated_internal_id ?? null,
      description: r.Description ?? null,
      awardAmount: Number(r["Award Amount"] ?? 0),
      awardDate: r["Start Date"] ?? null,
      naicsCode: r["NAICS Code"] ?? naicsCode ?? null,
      agencyName: r["Awarding Agency"] ?? null,
      placeOfPerformance: r["Place of Performance State Code"] ?? state ?? null,
    }));

    const totalAmount = awards.reduce((s, a) => s + a.awardAmount, 0);
    const largestAward = awards.length ? Math.max(...awards.map((a) => a.awardAmount)) : 0;
    const agencies = [...new Set(awards.map((a) => a.agencyName).filter(Boolean))] as string[];
    const sortedByDate = [...awards].sort((a, b) =>
      (b.awardDate ?? "").localeCompare(a.awardDate ?? "")
    );
    const mostRecent = sortedByDate[0]?.awardDate ?? null;

    return {
      totalAwardedAmount: totalAmount,
      awardCount: result.page_metadata?.total ?? awards.length,
      largestAward,
      mostRecentAward: mostRecent,
      agenciesWorkedWith: agencies,
      awards,
    };
  } catch (err: any) {
    console.warn(`[usaspending] Award history failed for UEI ${uei}: ${err.message}`);
    return {
      totalAwardedAmount: 0,
      awardCount: 0,
      largestAward: 0,
      mostRecentAward: null,
      agenciesWorkedWith: [],
      awards: [],
    };
  }
}
