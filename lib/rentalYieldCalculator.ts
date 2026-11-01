export interface PropertyInvestmentConfig {
  propertyPurchasePriceInr: number; // e.g. ₹80,00,000
  registrationAndStampDutyInr?: number; // e.g. 6% = ₹4,80,000
  monthlyRentInr: number; // e.g. ₹25,000
  annualPropertyTaxInr?: number; // e.g. ₹8,000
  monthlyMaintenanceSocietyDuesInr?: number; // e.g. ₹3,500
  expectedVacancyWeeksPerYear?: number; // e.g. 3 weeks
  propertyType?: "residential" | "commercial";
  annualCapitalAppreciationPct?: number; // e.g. 5.5%
}

export interface RentalYieldReport {
  propertyType: "residential" | "commercial";
  totalAcquisitionCostInr: number;
  grossAnnualRentInr: number;
  grossRentalYieldPct: number;
  netAnnualOperatingIncomeInr: number;
  netRentalYieldPct: number;
  vacancyLossInr: number;
  annualMaintenanceAndTaxInr: number;
  taxSection24aStandardDeductionInr: number; // 30% of Net Annual Value
  taxableRentalIncomeInr: number;
  tenYearProjectedCapitalAppreciationInr: number;
  tenYearTotalWealthCreatedInr: number; // 10 yrs rent + 10 yrs property appreciation
  yieldVerdict: string;
}

export const DEFAULT_RESIDENTIAL_APPRECIATION_PCT = 5.0;
export const DEFAULT_COMMERCIAL_APPRECIATION_PCT = 6.5;

/**
 * Calculates Real Estate Gross/Net Rental Yield, Section 24(a) Tax Deductions & 10-Yr Wealth Creation.
 */
export function calculateRentalYield(config: PropertyInvestmentConfig): RentalYieldReport {
  const price = Math.max(100000, config.propertyPurchasePriceInr);
  const stampDuty = config.registrationAndStampDutyInr ?? Math.round(price * 0.06);
  const totalCost = price + stampDuty;

  const monthlyRent = Math.max(0, config.monthlyRentInr);
  const grossAnnualRent = monthlyRent * 12;

  const vacancyWeeks = Math.max(0, Math.min(52, config.expectedVacancyWeeksPerYear ?? 2));
  const vacancyLoss = Math.round((grossAnnualRent / 52) * vacancyWeeks);

  const propTax = Math.max(0, config.annualPropertyTaxInr ?? Math.round(price * 0.001));
  const monthlyMaint = Math.max(0, config.monthlyMaintenanceSocietyDuesInr ?? 0);
  const annualMaint = monthlyMaint * 12;

  // Net Operating Income (NOI) = Gross Rent - Vacancy - Tax - Maintenance
  const netOperatingIncome = Math.max(0, grossAnnualRent - vacancyLoss - propTax - annualMaint);

  const grossYield = totalCost > 0 ? Number(((grossAnnualRent / totalCost) * 100).toFixed(2)) : 0;
  const netYield = totalCost > 0 ? Number(((netOperatingIncome / totalCost) * 100).toFixed(2)) : 0;

  // Income Tax Act: Section 24(a) allows flat 30% standard deduction on Net Annual Value (Gross Rent - Municipal Taxes)
  const netAnnualValue = Math.max(0, grossAnnualRent - propTax);
  const sec24aDeduction = Math.round(netAnnualValue * 0.3);
  const taxableRent = Math.max(0, netAnnualValue - sec24aDeduction);

  const propType = config.propertyType || "residential";
  const appreciationRate =
    (config.annualCapitalAppreciationPct ??
      (propType === "commercial"
        ? DEFAULT_COMMERCIAL_APPRECIATION_PCT
        : DEFAULT_RESIDENTIAL_APPRECIATION_PCT)) / 100;

  // 10-Year Future Property Value = P * (1 + r)^10
  const futurePropValue = Math.round(price * Math.pow(1 + appreciationRate, 10));
  const capitalAppreciationGain = futurePropValue - price;
  const tenYearRentTotal = netOperatingIncome * 10;
  const totalWealthCreated = capitalAppreciationGain + tenYearRentTotal;

  let verdict = "Moderate residential yield.";
  if (netYield >= 6.0) {
    verdict = "🔥 High-Performance Commercial Grade Yield (6%+ net).";
  } else if (netYield >= 3.5) {
    verdict = "Strong Residential Yield (Outperforming 2.5% Indian metro average).";
  } else {
    verdict = "Sub-optimal cash flow yield. Heavily reliant on future capital appreciation.";
  }

  return {
    propertyType: propType,
    totalAcquisitionCostInr: totalCost,
    grossAnnualRentInr: grossAnnualRent,
    grossRentalYieldPct: grossYield,
    netAnnualOperatingIncomeInr: netOperatingIncome,
    netRentalYieldPct: netYield,
    vacancyLossInr: vacancyLoss,
    annualMaintenanceAndTaxInr: propTax + annualMaint,
    taxSection24aStandardDeductionInr: sec24aDeduction,
    taxableRentalIncomeInr: taxableRent,
    tenYearProjectedCapitalAppreciationInr: capitalAppreciationGain,
    tenYearTotalWealthCreatedInr: totalWealthCreated,
    yieldVerdict: verdict,
  };
}

