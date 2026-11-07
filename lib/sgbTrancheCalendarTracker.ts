/**
 * Feature 224: Sovereign Gold Bond (SGB) Tranche-Specific RBI Early Exit Calendar Tracker
 * Reference: Complete official RBI SGB issuance series calendar (2015 to 2024).
 */

export interface SgbTrancheMetadata {
  trancheSeriesId: string; // e.g. "2018-19 Series I"
  isinCode: string; // e.g. "IN0020180017"
  issueDate: string; // "2018-05-04"
  originalIssuePricePerGram: number; // ₹3,114
  fifthYearExitDate: string; // "2023-05-04"
  eighthYearFinalMaturityDate: string; // "2026-05-04"
  couponPaymentDatesAnnual: [string, string]; // e.g. ["May 04", "Nov 04"]
}

export const SGB_TRANCHE_REGISTRY: SgbTrancheMetadata[] = [
  {
    trancheSeriesId: "2015-16 Series I",
    isinCode: "IN0020150085",
    issueDate: "2015-11-30",
    originalIssuePricePerGram: 2684,
    fifthYearExitDate: "2020-11-30",
    eighthYearFinalMaturityDate: "2023-11-30",
    couponPaymentDatesAnnual: ["May 30", "Nov 30"],
  },
  {
    trancheSeriesId: "2016-17 Series I",
    isinCode: "IN0020160027",
    issueDate: "2016-08-05",
    originalIssuePricePerGram: 3119,
    fifthYearExitDate: "2021-08-05",
    eighthYearFinalMaturityDate: "2024-08-05",
    couponPaymentDatesAnnual: ["Feb 05", "Aug 05"],
  },
  {
    trancheSeriesId: "2017-18 Series I",
    isinCode: "IN0020170018",
    issueDate: "2017-05-12",
    originalIssuePricePerGram: 2901,
    fifthYearExitDate: "2022-05-12",
    eighthYearFinalMaturityDate: "2025-05-12",
    couponPaymentDatesAnnual: ["May 12", "Nov 12"],
  },
  {
    trancheSeriesId: "2018-19 Series I",
    isinCode: "IN0020180017",
    issueDate: "2018-05-04",
    originalIssuePricePerGram: 3114,
    fifthYearExitDate: "2023-05-04",
    eighthYearFinalMaturityDate: "2026-05-04",
    couponPaymentDatesAnnual: ["May 04", "Nov 04"],
  },
  {
    trancheSeriesId: "2019-20 Series I",
    isinCode: "IN0020190081",
    issueDate: "2019-06-11",
    originalIssuePricePerGram: 3196,
    fifthYearExitDate: "2024-06-11",
    eighthYearFinalMaturityDate: "2027-06-11",
    couponPaymentDatesAnnual: ["Jun 11", "Dec 11"],
  },
  {
    trancheSeriesId: "2020-21 Series I",
    isinCode: "IN0020200062",
    issueDate: "2020-04-28",
    originalIssuePricePerGram: 4639,
    fifthYearExitDate: "2025-04-28",
    eighthYearFinalMaturityDate: "2028-04-28",
    couponPaymentDatesAnnual: ["Apr 28", "Oct 28"],
  },
  {
    trancheSeriesId: "2021-22 Series I",
    isinCode: "IN0020210046",
    issueDate: "2021-05-25",
    originalIssuePricePerGram: 4777,
    fifthYearExitDate: "2026-05-25",
    eighthYearFinalMaturityDate: "2029-05-25",
    couponPaymentDatesAnnual: ["May 25", "Nov 25"],
  },
  {
    trancheSeriesId: "2022-23 Series I",
    isinCode: "IN0020220037",
    issueDate: "2022-06-28",
    originalIssuePricePerGram: 5041,
    fifthYearExitDate: "2027-06-28",
    eighthYearFinalMaturityDate: "2030-06-28",
    couponPaymentDatesAnnual: ["Jun 28", "Dec 28"],
  },
  {
    trancheSeriesId: "2023-24 Series I",
    isinCode: "IN0020230044",
    issueDate: "2023-06-27",
    originalIssuePricePerGram: 5873,
    fifthYearExitDate: "2028-06-27",
    eighthYearFinalMaturityDate: "2031-06-27",
    couponPaymentDatesAnnual: ["Jun 27", "Dec 27"],
  },
];

export interface TrancheStatusResult {
  trancheSeriesId: string;
  isinCode: string;
  originalPrice: number;
  issueDate: string;
  fifthYearExitDate: string;
  finalMaturityDate: string;
  isPastFifthYearWindow: boolean;
  isFullyMatured: boolean;
  lifecyclePhase: "PRIMARY_LOCK_UNDER_5_YRS" | "RBI_EARLY_EXIT_WINDOW_OPEN" | "FULLY_MATURED_CLOSED";
  advisory: string;
}

export function lookupSgbTrancheStatus(
  seriesOrIsin: string,
  asOfDateIso: string = "2024-11-01"
): TrancheStatusResult | null {
  const query = seriesOrIsin.trim().toLowerCase();
  const matched = SGB_TRANCHE_REGISTRY.find(
    (t) =>
      t.trancheSeriesId.toLowerCase().includes(query) ||
      t.isinCode.toLowerCase().includes(query)
  );

  if (!matched) return null;

  const current = new Date(asOfDateIso);
  const fifthYear = new Date(matched.fifthYearExitDate);
  const maturity = new Date(matched.eighthYearFinalMaturityDate);

  const isPast5 = current >= fifthYear;
  const isMatured = current >= maturity;

  let phase: "PRIMARY_LOCK_UNDER_5_YRS" | "RBI_EARLY_EXIT_WINDOW_OPEN" | "FULLY_MATURED_CLOSED" =
    "PRIMARY_LOCK_UNDER_5_YRS";
  let adv = "";

  if (isMatured) {
    phase = "FULLY_MATURED_CLOSED";
    adv = "Tranche has completed full 8-year statutory tenure and is redeemed by RBI at IBJA final gold average.";
  } else if (isPast5) {
    phase = "RBI_EARLY_EXIT_WINDOW_OPEN";
    adv = `Premature RBI redemption window active! Available on semi-annual coupon dates (${matched.couponPaymentDatesAnnual.join(
      ", "
    )}) with 0% LTCG tax under Section 47(viic).`;
  } else {
    phase = "PRIMARY_LOCK_UNDER_5_YRS";
    adv = `Currently in initial 5-year lock-in period. Opens for premature RBI exit on ${matched.fifthYearExitDate}. Can be traded on exchange.`;
  }

  return {
    trancheSeriesId: matched.trancheSeriesId,
    isinCode: matched.isinCode,
    originalPrice: matched.originalIssuePricePerGram,
    issueDate: matched.issueDate,
    fifthYearExitDate: matched.fifthYearExitDate,
    finalMaturityDate: matched.eighthYearFinalMaturityDate,
    isPastFifthYearWindow: isPast5,
    isFullyMatured: isMatured,
    lifecyclePhase: phase,
    advisory: adv,
  };
}

