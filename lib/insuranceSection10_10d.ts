export interface InsurancePolicy10DInput {
  annualPremiumInr: number; // e.g. ₹6,50,000
  policyTermYears: number; // e.g. 10 years
  premiumPayingTermYears: number; // e.g. 10 years
  estimatedMaturityProceedsInr: number; // e.g. ₹95,00,000
  isIssuedPostApril2023: boolean; // Finance Act 2023 applies to policies post 01-Apr-2023
  isDeathClaim: boolean; // Death benefit is ALWAYS 100% tax-free!
  taxSlabRatePct?: number; // e.g. 30%
}

export interface InsurancePolicy10DReport {
  annualPremiumInr: number;
  totalPremiumsPaidInr: number;
  maturityProceedsInr: number;
  isMaturityTaxExempt: boolean;
  statutoryThresholdInr: number; // ₹5,00,000
  taxableNetIncomeInr: number; // Maturity proceeds - Total premiums paid
  estimatedTaxPayableInr: number; // Slab rate + cess
  tdsUnder194DaInr: number; // 5% TDS by insurer
  netPostTaxInflowInr: number;
  statutoryNotes: string;
}

export const SEC_10_10D_ANNUAL_PREMIUM_CAP_INR = 500000;
export const SEC_194DA_TDS_RATE_PCT = 5.0;

/**
 * Calculates Section 10(10D) life insurance maturity tax exemption
 * and models Finance Act 2023 taxation on annual premiums exceeding ₹5,00,000.
 */
export function calculateInsuranceSection10_10D(input: InsurancePolicy10DInput): InsurancePolicy10DReport {
  const premium = Math.max(0, input.annualPremiumInr);
  const ppt = Math.max(1, input.premiumPayingTermYears);
  const totalPremiums = premium * ppt;
  const maturity = Math.max(0, input.estimatedMaturityProceedsInr);
  const slabRate = ((input.taxSlabRatePct ?? 30) / 100) * 1.04;

  // Death benefit is ALWAYS 100% exempt from income tax
  if (input.isDeathClaim) {
    return {
      annualPremiumInr: premium,
      totalPremiumsPaidInr: totalPremiums,
      maturityProceedsInr: maturity,
      isMaturityTaxExempt: true,
      statutoryThresholdInr: SEC_10_10D_ANNUAL_PREMIUM_CAP_INR,
      taxableNetIncomeInr: 0,
      estimatedTaxPayableInr: 0,
      tdsUnder194DaInr: 0,
      netPostTaxInflowInr: maturity,
      statutoryNotes: 'Death benefit payout is 100% TAX-FREE under Section 10(10D), unaffected by the ₹5 Lakh premium threshold.',
    };
  }

  // Pre-April 2023 policies are grandfathered and 100% exempt (subject to 10x cover rule)
  if (!input.isIssuedPostApril2023) {
    return {
      annualPremiumInr: premium,
      totalPremiumsPaidInr: totalPremiums,
      maturityProceedsInr: maturity,
      isMaturityTaxExempt: true,
      statutoryThresholdInr: SEC_10_10D_ANNUAL_PREMIUM_CAP_INR,
      taxableNetIncomeInr: 0,
      estimatedTaxPayableInr: 0,
      tdsUnder194DaInr: 0,
      netPostTaxInflowInr: maturity,
      statutoryNotes: 'Grandfathered policy issued prior to April 1, 2023. Maturity is 100% TAX-FREE under Section 10(10D).',
    };
  }

  // Post-April 2023 policies: Taxable if annual premium > ₹5,00,000
  const isBreached = premium > SEC_10_10D_ANNUAL_PREMIUM_CAP_INR;

  if (!isBreached) {
    return {
      annualPremiumInr: premium,
      totalPremiumsPaidInr: totalPremiums,
      maturityProceedsInr: maturity,
      isMaturityTaxExempt: true,
      statutoryThresholdInr: SEC_10_10D_ANNUAL_PREMIUM_CAP_INR,
      taxableNetIncomeInr: 0,
      estimatedTaxPayableInr: 0,
      tdsUnder194DaInr: 0,
      netPostTaxInflowInr: maturity,
      statutoryNotes: `Annual premium of ₹${premium.toLocaleString('en-IN')} is within ₹5,00,000 threshold. Maturity is 100% TAX-FREE under Section 10(10D).`,
    };
  }

  // Taxable under Section 56(2)(xiii): Net gain = Maturity - Total Premiums
  const netGain = Math.max(0, maturity - totalPremiums);
  const taxPayable = Math.round(netGain * slabRate);
  const tds = Math.round(netGain * (SEC_194DA_TDS_RATE_PCT / 100));
  const netInflow = maturity - taxPayable;

  return {
    annualPremiumInr: premium,
    totalPremiumsPaidInr: totalPremiums,
    maturityProceedsInr: maturity,
    isMaturityTaxExempt: false,
    statutoryThresholdInr: SEC_10_10D_ANNUAL_PREMIUM_CAP_INR,
    taxableNetIncomeInr: netGain,
    estimatedTaxPayableInr: taxPayable,
    tdsUnder194DaInr: tds,
    netPostTaxInflowInr: netInflow,
    statutoryNotes: `TAXABLE UNDER SECTION 56(2)(xiii): Annual premium exceeds ₹5 Lakhs cap. Net gain of ₹${netGain.toLocaleString('en-IN')} is taxed at slab rates. Insurer will deduct 5% TDS (₹${tds.toLocaleString('en-IN')}) under Section 194DA.`,
  };
}
