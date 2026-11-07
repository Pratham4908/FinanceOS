/**
 * Feature 231: Employee Provident Fund (EPF) ₹2.5 Lakhs Annual Employee Contribution Taxable Interest Split (Rule 9D)
 * Reference: Section 10(11), Section 10(12) provisos of Income Tax Act 1961, Rule 9D of Income Tax Rules 1962.
 */

export interface EpfRule9dInput {
  financialYear: string; // e.g. "2024-25"
  annualEmployeeContributionInFy: number; // Voluntary PF (VPF) + Mandatory EPF
  hasEmployerContribution: boolean; // If yes, cap is ₹2.5 Lakhs. If no (government/trust where no employer share), cap is ₹5.0 Lakhs.
  epfInterestRatePercent?: number; // 8.25% p.a.
  openingTaxableAccountBalance?: number; // Accumulated prior taxable contribution balance
  employeeTaxSlabRatePercent: number; // e.g. 30%
}

export interface EpfRule9dResult {
  statutoryThreshold: number; // ₹2.5 Lakhs or ₹5.0 Lakhs
  nonTaxableContributionPortion: number;
  taxableContributionExcessPortion: number;
  interestOnNonTaxablePortion: number; // 100% Tax-Free
  interestOnTaxableExcessPortion: number; // Taxable under Income from Other Sources
  totalEpfInterestAccrued: number;
  taxPayableOnInterest: number;
  effectivePostTaxYieldPercent: number;
  rule9dLedgerBreakdown: {
    nonTaxableLedgerCredit: number;
    taxableLedgerCredit: number;
  };
  complianceSummary: string;
}

export function calculateEpfRule9dTaxSplit(input: EpfRule9dInput): EpfRule9dResult {
  const {
    annualEmployeeContributionInFy,
    hasEmployerContribution,
    epfInterestRatePercent = 8.25,
    openingTaxableAccountBalance = 0,
    employeeTaxSlabRatePercent,
  } = input;

  // Statutory threshold: ₹2,50,000 if employer contributes; ₹5,00,000 if no employer contribution
  const threshold = hasEmployerContribution ? 250000 : 500000;

  const nonTaxableContrib = Math.min(annualEmployeeContributionInFy, threshold);
  const taxableContrib = Math.max(0, annualEmployeeContributionInFy - threshold);

  // Interest calculation
  // Non-taxable interest:
  const nonTaxableInterest = Math.round(
    nonTaxableContrib * (epfInterestRatePercent / 100)
  );

  // Taxable interest is calculated on (opening taxable balance + current taxable contribution)
  const totalTaxableBase = openingTaxableAccountBalance + taxableContrib;
  const taxableInterest = Math.round(
    totalTaxableBase * (epfInterestRatePercent / 100)
  );

  const totalInterest = nonTaxableInterest + taxableInterest;
  const taxRateWithCess = (employeeTaxSlabRatePercent * 1.04) / 100;
  const taxPayable = Math.round(taxableInterest * taxRateWithCess);

  const netTotalInterest = totalInterest - taxPayable;
  const totalContrib = annualEmployeeContributionInFy + openingTaxableAccountBalance;
  const effectiveYield = totalContrib > 0 ? Number(((netTotalInterest / totalContrib) * 100).toFixed(2)) : epfInterestRatePercent;

  return {
    statutoryThreshold: threshold,
    nonTaxableContributionPortion: nonTaxableContrib,
    taxableContributionExcessPortion: taxableContrib,
    interestOnNonTaxablePortion: nonTaxableInterest,
    interestOnTaxableExcessPortion: taxableInterest,
    totalEpfInterestAccrued: totalInterest,
    taxPayableOnInterest: taxPayable,
    effectivePostTaxYieldPercent: effectiveYield,
    rule9dLedgerBreakdown: {
      nonTaxableLedgerCredit: nonTaxableContrib + nonTaxableInterest,
      taxableLedgerCredit: taxableContrib + taxableInterest,
    },
    complianceSummary: taxableContrib > 0
      ? `Rule 9D Split Active: Employee contribution of ₹${annualEmployeeContributionInFy.toLocaleString()} exceeds statutory threshold of ₹${threshold.toLocaleString()}. Excess ₹${taxableContrib.toLocaleString()} routed to Taxable Account. Interest of ₹${taxableInterest.toLocaleString()} is fully taxable under Income from Other Sources (Tax: ₹${taxPayable.toLocaleString()}).`
      : `Full Tax Exemption: Annual contribution of ₹${annualEmployeeContributionInFy.toLocaleString()} is within ₹${threshold.toLocaleString()} ceiling. 100% of EPF interest (₹${totalInterest.toLocaleString()}) remains sovereign tax-free under Section 10(11)/10(12).`,
  };
}

