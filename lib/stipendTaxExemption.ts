export interface StipendInput {
  monthlyStipendInr: number; // e.g. ₹5,000 (PM Internship Scheme) or ₹25,000 (corporate internship)
  durationMonths: number; // e.g. 12 months
  oneTimeGrantInr?: number; // e.g. ₹6,000 incidentals grant
  isGrantedForEducationalTraining: boolean; // meets cost of education / skills training
}

export interface StipendTaxReport {
  totalAnnualStipendInr: number;
  isFullyExemptUnderSection10_16: boolean;
  taxableStipendInr: number;
  applicableTdsUnderSection194J: number;
  exemptionProvision: string;
}

/**
 * Calculates Taxation / Section 10(16) Exemption for Internship & PM Apprenticeship Stipends.
 * Under Section 10(16) of the Income Tax Act:
 * Scholarships or stipends granted to meet the cost of education (including living expenses
 * incurred during training) are 100% EXEMPT from income tax.
 */
export function evaluateStipendTaxExemption(input: StipendInput): StipendTaxReport {
  const monthly = Math.max(0, input.monthlyStipendInr);
  const months = Math.max(1, input.durationMonths);
  const grant = Math.max(0, input.oneTimeGrantInr || 0);

  const totalReceived = monthly * months + grant;
  const isExempt = input.isGrantedForEducationalTraining;

  const taxableAmount = isExempt ? 0 : totalReceived;
  // If not exempt and paid as professional fee, 10% TDS under 194J applies if > 30k
  const tds = !isExempt && totalReceived > 30000 ? Math.round(totalReceived * 0.1) : 0;

  return {
    totalAnnualStipendInr: totalReceived,
    isFullyExemptUnderSection10_16: isExempt,
    taxableStipendInr: taxableAmount,
    applicableTdsUnderSection194J: tds,
    exemptionProvision: isExempt
      ? "Section 10(16): 100% Tax-Free! Stipends and grants awarded to meet the cost of education or vocational internship are wholly exempt from income tax."
      : "Taxable as Professional Income or Income from Other Sources (no educational training certificate).",
  };
}

