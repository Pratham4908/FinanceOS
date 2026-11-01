export interface EpfVpfInput {
  annualEmployeeContributionInr: number; // EPF mandatory 12% + VPF voluntary contribution
  isEmployerContributionPresent?: boolean; // True for standard private EPF (₹2.5L cap), False for GPF (₹5L cap)
  epfDeclaredInterestRatePct?: number; // 8.25% p.a.
  taxSlabRatePct?: number; // e.g. 30%
}

export interface EpfVpfReport {
  annualTotalContributionInr: number;
  statutoryExemptLimitInr: number; // ₹2.5 Lakhs or ₹5.0 Lakhs
  nonTaxableBucketContributionInr: number;
  taxableBucketContributionInr: number; // Excess above ₹2.5L
  isExcessContributionPresent: boolean;
  annualTaxFreeInterestInr: number;
  annualTaxableGrossInterestInr: number;
  epfoTdsDeductedInr: number; // 10% TDS under Sec 194A
  netPostTaxInterestOnExcessInr: number;
  effectivePostTaxYieldOnExcessPct: number; // e.g. 8.25% * (1 - 0.312) = 5.68%
  assetAllocationAdvisory: string;
}

export const EPF_STATUTORY_EXEMPT_CAP_INR = 250000;
export const EPF_GOVT_GPF_EXEMPT_CAP_INR = 500000;
export const EPF_DEFAULT_INTEREST_RATE_PCT = 8.25;

/**
 * Calculates Rule 9D EPF/VPF Non-Taxable vs Taxable Contribution Accounts
 * and computes tax drag on annual contributions exceeding ₹2,50,000.
 */
export function calculateEpfVpfTaxableBuckets(input: EpfVpfInput): EpfVpfReport {
  const totalContr = Math.max(0, input.annualEmployeeContributionInr);
  const hasEmployer = input.isEmployerContributionPresent ?? true;
  const exemptCap = hasEmployer ? EPF_STATUTORY_EXEMPT_CAP_INR : EPF_GOVT_GPF_EXEMPT_CAP_INR;
  const ratePct = input.epfDeclaredInterestRatePct ?? EPF_DEFAULT_INTEREST_RATE_PCT;
  const rate = ratePct / 100;
  const slabRate = ((input.taxSlabRatePct ?? 30) / 100) * 1.04;

  const nonTaxableContr = Math.min(exemptCap, totalContr);
  const taxableContr = Math.max(0, totalContr - exemptCap);
  const isExcess = taxableContr > 0;

  const taxFreeInterest = Math.round(nonTaxableContr * rate);
  const taxableGrossInterest = Math.round(taxableContr * rate);
  const epfoTds = Math.round(taxableGrossInterest * 0.10);
  const totalTaxOnInterest = Math.round(taxableGrossInterest * slabRate);
  const netPostTaxInterest = taxableGrossInterest - totalTaxOnInterest;

  const effectiveYieldPct = Number((ratePct * (1 - slabRate)).toFixed(2));

  let advice = "";
  if (!isExcess) {
    advice = `Your ₹${totalContr.toLocaleString('en-IN')} contribution is within ₹${exemptCap.toLocaleString('en-IN')} limit. 100% of your ₹${taxFreeInterest.toLocaleString('en-IN')} annual interest is completely TAX-FREE!`;
  } else {
    advice = `Excess ₹${taxableContr.toLocaleString('en-IN')} is parked in Taxable Account (Rule 9D). Post-tax yield drops to ${effectiveYieldPct}%. Consider redirecting excess to PPF (7.1% EEE) or Arbitrage Funds (12.5% LTCG) for higher post-tax alpha!`;
  }

  return {
    annualTotalContributionInr: totalContr,
    statutoryExemptLimitInr: exemptCap,
    nonTaxableBucketContributionInr: nonTaxableContr,
    taxableBucketContributionInr: taxableContr,
    isExcessContributionPresent: isExcess,
    annualTaxFreeInterestInr: taxFreeInterest,
    annualTaxableGrossInterestInr: taxableGrossInterest,
    epfoTdsDeductedInr: epfoTds,
    netPostTaxInterestOnExcessInr: netPostTaxInterest,
    effectivePostTaxYieldOnExcessPct: effectiveYieldPct,
    assetAllocationAdvisory: advice,
  };
}
