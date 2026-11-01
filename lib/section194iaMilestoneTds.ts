/**
 * Feature 197: Section 194-IA 1% TDS on Property Purchase: Installment Milestone Payment Engine
 * Reference: Section 194-IA, Finance Act 2019/2022 amendments, Form 26QB rules.
 */

export interface PropertyInstallmentMilestone {
  milestoneName: string;
  installmentAmount: number;
  paymentDueDate: string; // ISO date
  isAdvanceOrBooking: boolean;
}

export interface Section194iaMilestoneInput {
  totalAgreedConsideration: number; // Stamp duty value or agreement value, whichever is higher
  milestones: PropertyInstallmentMilestone[];
  sellerHasPan: boolean;
}

export interface MilestoneTdsBreakdown {
  milestoneName: string;
  installmentAmount: number;
  tdsDeductible: number;
  netPayableToBuilder: number;
  form26qbDeadlineDate: string;
}

export interface Section194iaMilestoneResult {
  isSection194iaApplicable: boolean; // Applicable if total consideration >= ₹50,00,000
  totalConsiderationThreshold: number; // ₹50 Lakhs
  tdsRate: number; // 1% if PAN present, 20% if no PAN (Sec 206AA)
  totalTdsAcrossMilestones: number;
  totalNetToBuilder: number;
  milestoneBreakdown: MilestoneTdsBreakdown[];
  complianceWarning: string;
}

const SECTION_194IA_THRESHOLD = 5000000; // ₹50 Lakhs

export function calculateSection194iaMilestones(
  input: Section194iaMilestoneInput
): Section194iaMilestoneResult {
  const { totalAgreedConsideration, milestones, sellerHasPan } = input;

  // Crucial Rule: TDS under Section 194-IA applies if total aggregate deal value >= ₹50 Lakhs.
  // Even if individual installments are only ₹2 Lakhs or ₹5 Lakhs each, TDS must be deducted on EVERY installment!
  const isApplicable = totalAgreedConsideration >= SECTION_194IA_THRESHOLD;
  const tdsRate = !isApplicable ? 0 : sellerHasPan ? 1 : 20;

  let totalTds = 0;
  let totalNet = 0;

  const milestoneBreakdown: MilestoneTdsBreakdown[] = milestones.map((m) => {
    const tds = isApplicable ? Math.round((m.installmentAmount * tdsRate) / 100) : 0;
    const netPayable = m.installmentAmount - tds;
    totalTds += tds;
    totalNet += netPayable;

    // Form 26QB deadline: 30 days from the end of the month in which deduction was made
    const dueDate = new Date(m.paymentDueDate);
    const endOfMonth = new Date(dueDate.getFullYear(), dueDate.getMonth() + 1, 0);
    const filingDeadline = new Date(endOfMonth.getTime() + 30 * 24 * 60 * 60 * 1000);
    const formattedDeadline = filingDeadline.toISOString().split("T")[0];

    return {
      milestoneName: m.milestoneName,
      installmentAmount: m.installmentAmount,
      tdsDeductible: tds,
      netPayableToBuilder: netPayable,
      form26qbDeadlineDate: formattedDeadline,
    };
  });

  return {
    isSection194iaApplicable: isApplicable,
    totalConsiderationThreshold: SECTION_194IA_THRESHOLD,
    tdsRate,
    totalTdsAcrossMilestones: totalTds,
    totalNetToBuilder: totalNet,
    milestoneBreakdown,
    complianceWarning: isApplicable
      ? sellerHasPan
        ? "1% TDS is legally mandatory on EACH installment milestone. Form 26QB challan-cum-statement must be deposited within 30 days of month-end."
        : "CRITICAL: Seller PAN missing! Section 206AA mandates penal 20% TDS on all installments."
      : "Property consideration is below ₹50 Lakhs. Section 194-IA TDS is NOT applicable.",
  };
}
