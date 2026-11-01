export interface SolarSystemConfig {
  monthlyElectricityBillInr: number; // e.g. ₹3,500
  systemCapacityKw?: number; // 1, 2, or 3+ kW (defaults based on bill)
  electricityRatePerUnitInr?: number; // e.g. ₹8.0 / unit
}

export interface SolarRooftopReport {
  recommendedCapacityKw: number;
  grossSystemCostInr: number;
  pmSuryaGharSubsidyInr: number; // ₹30k for 1kW, ₹60k for 2kW, ₹78k for 3kW+
  netInvestmentAfterSubsidyInr: number;
  monthlyUnitsGenerated: number; // ~130 units per kW
  monthlyElectricitySavingsInr: number;
  annualSavingsInr: number;
  paybackPeriodYears: number;
  twentyFiveYearNetSavingsInr: number;
  annualCo2OffsetTonnes: number;
  roiPercentage: number;
}

export const PM_SURYA_GHAR_MAX_SUBSIDY = 78000;

/**
 * Calculates PM Surya Ghar: Muft Bijli Yojana Rooftop Solar ROI, Subsidy & 25-Year Wealth Protection.
 */
export function calculateSolarRooftopRoi(config: SolarSystemConfig): SolarRooftopReport {
  const bill = Math.max(500, config.monthlyElectricityBillInr);
  const unitRate = config.electricityRatePerUnitInr || 8.0;
  const monthlyUnitsConsumed = Math.round(bill / unitRate);

  // Heuristic: 1 kW produces ~130 units/month
  let capacityKw = config.systemCapacityKw;
  if (!capacityKw) {
    if (monthlyUnitsConsumed <= 150) capacityKw = 1;
    else if (monthlyUnitsConsumed <= 280) capacityKw = 2;
    else capacityKw = 3;
  }
  capacityKw = Math.max(1, Math.min(10, capacityKw));

  // Benchmark turnkey system costs in India (~₹55,000 per kW)
  const grossCost = Math.round(capacityKw * 55000);

  // PM Surya Ghar Central Government Subsidy:
  // 1 kW: ₹30,000
  // 2 kW: ₹60,000
  // 3 kW and above: ₹78,000 (flat ceiling)
  let subsidy = 0;
  if (capacityKw === 1) subsidy = 30000;
  else if (capacityKw === 2) subsidy = 60000;
  else subsidy = PM_SURYA_GHAR_MAX_SUBSIDY;

  const netInvestment = Math.max(0, grossCost - subsidy);

  const unitsGenerated = Math.round(capacityKw * 130);
  // Savings cannot exceed current bill unless exported via net-metering
  const monthlySavings = Math.min(bill, Math.round(unitsGenerated * unitRate));
  const annualSavings = monthlySavings * 12;

  const paybackYears = annualSavings > 0 ? Number((netInvestment / annualSavings).toFixed(1)) : 99;

  // 25-Year Lifetime Savings (accounting for 0.5% annual degradation)
  // 25 yrs savings - initial net investment
  let twentyFiveYearGrossSavings = 0;
  let annualGen = annualSavings;
  for (let yr = 1; yr <= 25; yr++) {
    twentyFiveYearGrossSavings += annualGen;
    annualGen = Math.round(annualGen * 0.995);
  }
  const twentyFiveYearNetSavings = Math.max(0, twentyFiveYearGrossSavings - netInvestment);

  const roiPct = netInvestment > 0 ? Number(((twentyFiveYearNetSavings / netInvestment) * 100).toFixed(0)) : 0;
  const annualCo2 = Number(((unitsGenerated * 12 * 0.82) / 1000).toFixed(1)); // 0.82 kg CO2 per kWh grid factor

  return {
    recommendedCapacityKw: capacityKw,
    grossSystemCostInr: grossCost,
    pmSuryaGharSubsidyInr: subsidy,
    netInvestmentAfterSubsidyInr: netInvestment,
    monthlyUnitsGenerated: unitsGenerated,
    monthlyElectricitySavingsInr: monthlySavings,
    annualSavingsInr: annualSavings,
    paybackPeriodYears: paybackYears,
    twentyFiveYearNetSavingsInr: twentyFiveYearNetSavings,
    annualCo2OffsetTonnes: annualCo2,
    roiPercentage: roiPct,
  };
}

