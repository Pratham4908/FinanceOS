export interface HealthOpdInput {
  annualOpdRiderPremiumInr: number; // e.g. ₹7,500
  annualCoverageLimitInr: number; // e.g. ₹15,000 sub-limit
  estimatedAnnualOutpatientSpendInr: number; // e.g. ₹12,000
  averageDoctorConsultationFeeInr?: number; // e.g. ₹1,000
  taxSlabRatePct?: number; // Section 80D deduction, default 30%
}

export interface HealthOpdReport {
  annualRiderPremiumInr: number;
  coverageLimitInr: number;
  claimableOutpatientBenefitInr: number;
  section80dTaxSavedOnPremiumInr: number;
  netEffectiveRiderCostInr: number; // Premium - 80D tax saved
  netAnnualFinancialGainInr: number; // Claimable benefit - Net effective cost
  isRiderEconomicallyViable: boolean;
  breakEvenConsultationsPerYear: number;
  costBenefitAdvisory: string;
}

/**
 * Analyzes health insurance Outpatient Department (OPD) & dental cashless riders,
 * computing break-even consultations, Section 80D tax relief, and net economic value.
 */
export function calculateHealthOpdCostBenefit(input: HealthOpdInput): HealthOpdReport {
  const premium = Math.max(0, input.annualOpdRiderPremiumInr);
  const limit = Math.max(0, input.annualCoverageLimitInr);
  const outOfPocket = Math.max(0, input.estimatedAnnualOutpatientSpendInr);
  const fee = Math.max(100, input.averageDoctorConsultationFeeInr ?? 1000);
  const slabRate = ((input.taxSlabRatePct ?? 30) / 100) * 1.04;

  const claimable = Math.min(limit, outOfPocket);
  const taxSaved = Math.round(premium * slabRate);
  const netCost = premium - taxSaved;
  const netGain = claimable - netCost;
  const isViable = netGain > 0;

  const breakEvenVisits = Math.ceil(netCost / fee);

  return {
    annualRiderPremiumInr: premium,
    coverageLimitInr: limit,
    claimableOutpatientBenefitInr: claimable,
    section80dTaxSavedOnPremiumInr: taxSaved,
    netEffectiveRiderCostInr: netCost,
    netAnnualFinancialGainInr: netGain,
    isRiderEconomicallyViable: isViable,
    breakEvenConsultationsPerYear: breakEvenVisits,
    costBenefitAdvisory: isViable
      ? `RECOMMENDED: Rider generates +₹${netGain.toLocaleString('en-IN')} net annual gain after ₹${taxSaved.toLocaleString('en-IN')} Section 80D tax relief. Break-even achieved in ${breakEvenVisits} clinic visits.`
      : `NOT RECOMMENDED: Rider creates -₹${Math.abs(netGain).toLocaleString('en-IN')} drag. Paying out-of-pocket is more cost-effective unless OPD visits exceed ${breakEvenVisits}/year.`,
  };
}
