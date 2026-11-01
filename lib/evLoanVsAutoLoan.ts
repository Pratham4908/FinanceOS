export interface EvLoanVsAutoInput {
  vehicleCostInr: number; // e.g. ₹15,00,000
  loanAmountInr: number; // e.g. ₹12,00,000
  loanTenureYears: number; // e.g. 5 years
  interestRatePct?: number; // e.g. 9.0%
  annualRunningKm?: number; // e.g. 15,000 km/year
  petrolPricePerLiterInr?: number; // e.g. ₹105/L
  petrolMileageKmpl?: number; // e.g. 13 km/L
  evElectricityCostPerUnitInr?: number; // e.g. ₹8/unit
  evEfficiencyKmPerKwh?: number; // e.g. 7 km/kWh
  taxSlabRatePct?: number; // e.g. 30%
}

export interface EvLoanVsAutoReport {
  loanAmountInr: number;
  annualLoanInterestAvgInr: number;
  annual80eebTaxSavedInr: number; // Up to ₹1.5L interest * (30% + 4% cess)
  cumulative5Year80eebTaxSavedInr: number;
  annualPetrolCostInr: number;
  annualEvChargingCostInr: number;
  annualFuelSavingsInr: number;
  cumulative5YearFuelSavingsInr: number;
  total5YearEvFinancialAdvantageInr: number; // Tax saved + Fuel saved
  verdict: string;
}

export const SECTION_80EEB_MAX_ANNUAL_INTEREST_INR = 150000;

/**
 * Compares total 5-year ownership economics of Section 80EEB EV Loan
 * vs traditional ICE vehicle loan factoring in tax shields and operational fuel arbitrage.
 */
export function compareEvLoanVsStandardAutoLoan(input: EvLoanVsAutoInput): EvLoanVsAutoReport {
  const p = Math.max(100000, input.loanAmountInr);
  const years = Math.max(1, input.loanTenureYears);
  const rate = (input.interestRatePct ?? 9.0) / 100;
  const slabRate = ((input.taxSlabRatePct ?? 30) / 100) * 1.04;
  const km = Math.max(1000, input.annualRunningKm ?? 15000);

  // Reducing balance EMI & total interest
  const monthlyRate = rate / 12;
  const totalMonths = years * 12;
  const emi = Math.round((p * monthlyRate * Math.pow(1 + monthlyRate, totalMonths)) / (Math.pow(1 + monthlyRate, totalMonths) - 1));
  const totalInterest = emi * totalMonths - p;
  const annualAvgInterest = Math.round(totalInterest / years);

  // Section 80EEB allows up to ₹1,50,000 annual interest deduction
  const eligible80eebInterest = Math.min(SECTION_80EEB_MAX_ANNUAL_INTEREST_INR, annualAvgInterest);
  const annualTaxSaved = Math.round(eligible80eebInterest * slabRate);
  const cumulativeTaxSaved = annualTaxSaved * years;

  // Running costs
  const petrolPrice = input.petrolPricePerLiterInr ?? 105;
  const petrolMileage = Math.max(1, input.petrolMileageKmpl ?? 13);
  const annualPetrolCost = Math.round((km / petrolMileage) * petrolPrice);

  const electricityUnit = input.evElectricityCostPerUnitInr ?? 8;
  const evEfficiency = Math.max(1, input.evEfficiencyKmPerKwh ?? 7);
  const annualEvCost = Math.round((km / evEfficiency) * electricityUnit);

  const annualFuelSavings = Math.max(0, annualPetrolCost - annualEvCost);
  const cumulativeFuelSavings = annualFuelSavings * years;

  const total5YearAdvantage = cumulativeTaxSaved + cumulativeFuelSavings;

  return {
    loanAmountInr: p,
    annualLoanInterestAvgInr: annualAvgInterest,
    annual80eebTaxSavedInr: annualTaxSaved,
    cumulative5Year80eebTaxSavedInr: cumulativeTaxSaved,
    annualPetrolCostInr: annualPetrolCost,
    annualEvChargingCostInr: annualEvCost,
    annualFuelSavingsInr: annualFuelSavings,
    cumulative5YearFuelSavingsInr: cumulativeFuelSavings,
    total5YearEvFinancialAdvantageInr: total5YearAdvantage,
    verdict: `EV delivers ₹${total5YearAdvantage.toLocaleString('en-IN')} total 5-year financial lead: ₹${cumulativeTaxSaved.toLocaleString('en-IN')} from Section 80EEB tax shields + ₹${cumulativeFuelSavings.toLocaleString('en-IN')} in fuel operational savings!`,
  };
}

