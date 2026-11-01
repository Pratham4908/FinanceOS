export interface InflationProjection {
  years: number;
  futureValueInPresentTerms: number;
  purchasingPowerLossPct: number;
  chaiCupsPurchasable: number;
  petrolLitersPurchasable: number;
  goldGramsPurchasable: number;
  investedEquityValue: number; // if invested in Nifty @ 12% CAGR
  investedFdValue: number; // if invested in FD @ 7% CAGR
}

export interface InflationReport {
  principalAmount: number;
  inflationRatePct: number;
  tenYearPurchasingPower: number;
  tenYearLossPct: number;
  timeline: InflationProjection[];
  advice: string;
}

// Current benchmark prices (INR)
export const BENCHMARK_PRICES = {
  cupOfChai: 15, // ₹15 per cup
  literOfPetrol: 105, // ₹105 per liter
  gramOfGold: 7850, // ₹7,850 per gram 24K
};

/**
 * Calculates future purchasing power of a lump sum under steady inflation.
 * Real Value = Principal / (1 + inflation)^years
 */
export function calculateInflationTimeline(
  principalAmount = 100000,
  annualInflationPct = 6.0
): InflationReport {
  const principal = Math.max(100, principalAmount);
  const inflation = Math.max(0.01, annualInflationPct / 100);
  const yearsList = [1, 3, 5, 10, 15, 20];

  const timeline: InflationProjection[] = yearsList.map((years) => {
    // Value of idle cash in today's purchasing power
    const futureValueInPresentTerms = Math.round(principal / Math.pow(1 + inflation, years));
    const lossPct = Math.round(((principal - futureValueInPresentTerms) / principal) * 100);

    // Commodity affordability
    const inflatedChaiPrice = BENCHMARK_PRICES.cupOfChai * Math.pow(1 + inflation, years);
    const inflatedPetrolPrice = BENCHMARK_PRICES.literOfPetrol * Math.pow(1 + inflation, years);
    const inflatedGoldPrice = BENCHMARK_PRICES.gramOfGold * Math.pow(1 + inflation, years);

    const chaiCupsPurchasable = Math.floor(principal / inflatedChaiPrice);
    const petrolLitersPurchasable = Number((principal / inflatedPetrolPrice).toFixed(1));
    const goldGramsPurchasable = Number((principal / inflatedGoldPrice).toFixed(2));

    // Comparative investments (nominal future values)
    const investedEquityValue = Math.round(principal * Math.pow(1 + 0.12, years));
    const investedFdValue = Math.round(principal * Math.pow(1 + 0.07, years));

    return {
      years,
      futureValueInPresentTerms,
      purchasingPowerLossPct: lossPct,
      chaiCupsPurchasable,
      petrolLitersPurchasable,
      goldGramsPurchasable,
      investedEquityValue,
      investedFdValue,
    };
  });

  const tenYearProj = timeline.find((p) => p.years === 10) || timeline[3];

  let advice = "Keeping idle cash in a zero-interest account acts as a silent wealth destroyer.";
  if (tenYearProj.purchasingPowerLossPct >= 40) {
    advice = `At ${annualInflationPct}% inflation, keeping ₹${principal.toLocaleString("en-IN")} in cash will erase ~${tenYearProj.purchasingPowerLossPct}% of its real buying power in 10 years!`;
  }

  return {
    principalAmount: principal,
    inflationRatePct: annualInflationPct,
    tenYearPurchasingPower: tenYearProj.futureValueInPresentTerms,
    tenYearLossPct: tenYearProj.purchasingPowerLossPct,
    timeline,
    advice,
  };
}

