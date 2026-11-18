/**
 * Feature 351: Section 10(10D) Life Insurance Policy (LIP) ₹5 Lakh Premium Cap (Rule 8AD Engine)
 *
 * Statutory References:
 * - Section 10(10D) of the Income-tax Act, 1961 (as amended by Finance Act, 2023).
 * - CBDT Notification No. 61/2023 & Rule 8AD of the Income-tax Rules, 1962.
 * - Circular No. 15 of 2023 (Guidelines for removal of difficulties under Section 10(10D)).
 *
 * Key Statutory Rules:
 * 1. Post-01.04.2023 Policies:
 *    - Applies to non-ULIP life insurance policies (endowment, money-back, whole life, guaranteed savings)
 *      issued on or after April 1, 2023.
 * 2. ₹5,00,000 Aggregate Annual Premium Ceiling:
 *    - Where aggregate annual premium of post-April 2023 policies exceeds ₹5,00,000 in any previous year,
 *      maturity proceeds of excess policies lose Section 10(10D) exemption.
 * 3. Death Claim Absolute Immunity:
 *    - Any sum received on the death of the insured person is 100% TAX-FREE under Section 10(10D),
 *      regardless of premium size or multiple policies!
 * 4. Rule 8AD Optimization Matrix:
 *    - If multiple policies exist, the taxpayer can strategically select the combination of policies whose
 *      aggregate annual premium <= ₹5,00,000 to claim 100% tax exemption on maturity.
 *    - Excess policies: Income = Maturity Proceeds - Total Premiums Paid (Taxed under "Income from Other Sources").
 */

export interface LifeInsurancePolicyProfile {
  policyNumber: string;
  issueDateIsOnOrAfterApril1_2023: boolean;
  annualPremium: number;
  tenureYears: number;
  expectedMaturityPayout: number;
  isDeathClaim: boolean;
}

export interface Section10_10dInput {
  policies: LifeInsurancePolicyProfile[];
  taxpayerMarginalTaxRatePercent: number; // e.g. 30%
}

export interface EvaluatedPolicyStatus {
  policyNumber: string;
  annualPremium: number;
  is100PercentExempt: boolean;
  exemptionReason: string;
  expectedMaturity: number;
  totalPremiumsPaid: number;
  taxableIncomeComponent: number;
  taxPayable: number;
}

export interface Section10_10dResult {
  totalPoliciesEvaluated: number;
  aggregatePost2023AnnualPremium: number;
  isAggregatePremiumOver5Lakhs: boolean;
  totalExemptMaturityProceeds: number;
  totalTaxableMaturityProceeds: number;
  netTaxableIncomeUnderOtherSources: number;
  totalTaxLiabilityOnMaturity: number;
  evaluatedPolicies: EvaluatedPolicyStatus[];
  notes: string[];
}

export const LIP_PREMIUM_CAP_ANNUAL = 500000; // ₹5 Lakhs

export function calculateSection10_10dExemption(input: Section10_10dInput): Section10_10dResult {
  const notes: string[] = [];
  const taxRate = (input.taxpayerMarginalTaxRatePercent || 30) / 100;

  // Separate death claims and pre-2023 policies first (Always exempt)
  const evaluated: EvaluatedPolicyStatus[] = [];
  let post2023PremiumTotal = 0;
  let exemptProceeds = 0;
  let taxableProceeds = 0;
  let netTaxableIncome = 0;
  let totalTax = 0;

  const eligiblePost2023Policies: LifeInsurancePolicyProfile[] = [];

  for (const pol of input.policies) {
    const totalPremiums = pol.annualPremium * pol.tenureYears;

    if (pol.isDeathClaim) {
      evaluated.push({
        policyNumber: pol.policyNumber,
        annualPremium: pol.annualPremium,
        is100PercentExempt: true,
        exemptionReason: 'Death Claim: 100% statutory exemption under Section 10(10D) proviso.',
        expectedMaturity: pol.expectedMaturityPayout,
        totalPremiumsPaid: totalPremiums,
        taxableIncomeComponent: 0,
        taxPayable: 0,
      });
      exemptProceeds += pol.expectedMaturityPayout;
      continue;
    }

    if (!pol.issueDateIsOnOrAfterApril1_2023) {
      evaluated.push({
        policyNumber: pol.policyNumber,
        annualPremium: pol.annualPremium,
        is100PercentExempt: true,
        exemptionReason: 'Pre-April 2023 Policy: Grandfathered under older Section 10(10D) rules.',
        expectedMaturity: pol.expectedMaturityPayout,
        totalPremiumsPaid: totalPremiums,
        taxableIncomeComponent: 0,
        taxPayable: 0,
      });
      exemptProceeds += pol.expectedMaturityPayout;
      continue;
    }

    post2023PremiumTotal += pol.annualPremium;
    eligiblePost2023Policies.push(pol);
  }

  // Sort eligible post-2023 policies by highest return / maturity to maximize tax shield
  eligiblePost2023Policies.sort((a, b) => {
    const netA = a.expectedMaturityPayout - a.annualPremium * a.tenureYears;
    const netB = b.expectedMaturityPayout - b.annualPremium * b.tenureYears;
    return netB - netA;
  });

  let runningPremiumSum = 0;
  for (const pol of eligiblePost2023Policies) {
    const totalPremiums = pol.annualPremium * pol.tenureYears;

    if (runningPremiumSum + pol.annualPremium <= LIP_PREMIUM_CAP_ANNUAL) {
      runningPremiumSum += pol.annualPremium;
      evaluated.push({
        policyNumber: pol.policyNumber,
        annualPremium: pol.annualPremium,
        is100PercentExempt: true,
        exemptionReason: `Rule 8AD Qualified: Aggregate premium within ₹5 Lakhs threshold (Running: ₹${runningPremiumSum.toLocaleString('en-IN')}).`,
        expectedMaturity: pol.expectedMaturityPayout,
        totalPremiumsPaid: totalPremiums,
        taxableIncomeComponent: 0,
        taxPayable: 0,
      });
      exemptProceeds += pol.expectedMaturityPayout;
    } else {
      const netGain = Math.max(0, pol.expectedMaturityPayout - totalPremiums);
      const tax = netGain * taxRate;

      evaluated.push({
        policyNumber: pol.policyNumber,
        annualPremium: pol.annualPremium,
        is100PercentExempt: false,
        exemptionReason: `Non-Exempt (Excess over ₹5 Lakhs Cap): Net profit taxed under "Income from Other Sources".`,
        expectedMaturity: pol.expectedMaturityPayout,
        totalPremiumsPaid: totalPremiums,
        taxableIncomeComponent: Math.round(netGain),
        taxPayable: Math.round(tax),
      });

      taxableProceeds += pol.expectedMaturityPayout;
      netTaxableIncome += netGain;
      totalTax += tax;
    }
  }

  const isOver = post2023PremiumTotal > LIP_PREMIUM_CAP_ANNUAL;
  if (isOver) {
    notes.push(
      `Aggregate post-April 2023 annual premium (₹${post2023PremiumTotal.toLocaleString('en-IN')}) breaches ₹5 Lakh cap. Rule 8AD optimization engine applied.`,
    );
    notes.push(
      `Selected best-yielding policies under ₹5L cap for complete tax shield. Residual net gains (₹${Math.round(netTaxableIncome).toLocaleString('en-IN')}) taxed at ${(taxRate * 100).toFixed(0)}%.`,
    );
  } else {
    notes.push('All policies comfortably within ₹5 Lakh statutory threshold. 100% Tax-Free maturity.');
  }

  return {
    totalPoliciesEvaluated: input.policies.length,
    aggregatePost2023AnnualPremium: post2023PremiumTotal,
    isAggregatePremiumOver5Lakhs: isOver,
    totalExemptMaturityProceeds: Math.round(exemptProceeds),
    totalTaxableMaturityProceeds: Math.round(taxableProceeds),
    netTaxableIncomeUnderOtherSources: Math.round(netTaxableIncome),
    totalTaxLiabilityOnMaturity: Math.round(totalTax),
    evaluatedPolicies: evaluated,
    notes,
  };
}
