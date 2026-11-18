/**
 * Feature 307: Section 194-IB Monthly Rent TDS (₹50,000 / Month Limit & Rent-Cap Guard)
 * 
 * Statutory Income Tax Act Provisions:
 * - Applies to Individuals and HUFs (not subject to Section 44AB tax audit) paying rent to a resident landlord.
 * - Threshold: Monthly rent (or part of month) EXCEEDS ₹50,000!
 * - Rate of TDS:
 *   - Historically: 5%
 *   - Budget 2024 Amendment (Finance No. 2 Act, 2024): Reduced to 2% w.e.f. 1st October 2024!
 * - Timing of Deduction under Section 194-IB(2):
 *   - Deducted ONLY ONCE per financial year — in the last month of the financial year (March) OR
 *     in the last month of tenancy if property is vacated during the year.
 * - Section 194-IB(4) Protective Rent-Cap Guard (Non-PAN Penal Proviso):
 *   - Normally, if landlord fails to furnish valid PAN, Section 206AA imposes flat 20% penal TDS.
 *   - However, Section 194-IB(4) specifically caps the total TDS deduction at the AMOUNT OF RENT
 *     PAYABLE FOR THE LAST MONTH OF TENANCY!
 *   - Example: Monthly rent ₹60,000 for 12 months (Total ₹7,20,000). Without PAN, 20% = ₹1,44,000.
 *     Because of Section 194-IB(4) Rent-Cap Guard, TDS is capped at ₹60,000 (the last month's rent),
 *     ensuring tenant never pays out of pocket!
 * - Compliance:
 *   - No TAN required. Remit via PAN-based Form 26QC within 30 days from month end.
 *   - Issue Form 16C TDS Certificate to landlord within 15 days.
 */

export interface Section194ibInput {
  monthlyRentAmount: number;
  monthsOccupiedInFy: number; // 1 to 12
  deductionDateIso: string; // e.g. "2025-03-31" vs "2024-08-31"
  hasValidLandlordPan: boolean;
}

export interface Section194ibResult {
  isTdsApplicable: boolean;
  monthlyRentAmount: number;
  totalAnnualRentPaid: number;
  statutoryThresholdMonthly: number;
  applicableRatePercent: number;
  rawCalculatedTds: number;
  isRentCapGuardActivated: boolean;
  finalTdsToDeduct: number;
  netLastMonthRentPayableToLandlord: number;
  complianceNotes: string[];
}

export const SEC_194IB_MONTHLY_THRESHOLD = 50000; // ₹50,000 per month
export const SEC_194IB_OLD_RATE = 5.0; // Pre Oct 1, 2024
export const SEC_194IB_BUDGET_2024_NEW_RATE = 2.0; // Post Oct 1, 2024

export function evaluateSection194ibRentTds(input: Section194ibInput): Section194ibResult {
  const { monthlyRentAmount, monthsOccupiedInFy, deductionDateIso, hasValidLandlordPan } = input;

  const rent = Math.max(0, monthlyRentAmount);
  const months = Math.max(1, Math.min(12, monthsOccupiedInFy));
  const totalAnnualRent = rent * months;

  const complianceNotes: string[] = [];

  if (rent <= SEC_194IB_MONTHLY_THRESHOLD) {
    complianceNotes.push(
      `Monthly rent of ₹${rent.toLocaleString("en-IN")} does not exceed the statutory threshold of ₹50,000/month. Zero TDS required.`
    );
    return {
      isTdsApplicable: false,
      monthlyRentAmount: rent,
      totalAnnualRentPaid: totalAnnualRent,
      statutoryThresholdMonthly: SEC_194IB_MONTHLY_THRESHOLD,
      applicableRatePercent: 0,
      rawCalculatedTds: 0,
      isRentCapGuardActivated: false,
      finalTdsToDeduct: 0,
      netLastMonthRentPayableToLandlord: rent,
      complianceNotes,
    };
  }

  const isPostOct2024 = new Date(deductionDateIso) >= new Date("2024-10-01");
  const baseRate = isPostOct2024 ? SEC_194IB_BUDGET_2024_NEW_RATE : SEC_194IB_OLD_RATE;
  const effectiveRate = hasValidLandlordPan ? baseRate : 20.0;

  const rawTds = Math.round((totalAnnualRent * effectiveRate) / 100);

  // Protective Section 194-IB(4) Rent-Cap Guard: TDS cannot exceed last month's rent!
  const isRentCapGuardActivated = rawTds > rent;
  const finalTds = isRentCapGuardActivated ? rent : rawTds;
  const netLastMonthRent = Math.max(0, rent - finalTds);

  if (!hasValidLandlordPan) {
    complianceNotes.push(
      `Landlord PAN missing: Section 206AA triggers 20% penal rate (Raw TDS: ₹${rawTds.toLocaleString("en-IN")}).`
    );
    if (isRentCapGuardActivated) {
      complianceNotes.push(
        `🛡️ Section 194-IB(4) Rent-Cap Guard Activated: Total TDS capped strictly at last month's rent of ₹${rent.toLocaleString(
          "en-IN"
        )}.`
      );
    }
  } else {
    complianceNotes.push(
      isPostOct2024
        ? "Budget 2024 Amendment: Reduced 2% TDS rate applied (w.e.f. 1st Oct 2024)."
        : "Legacy 5% TDS rate applied (prior to 1st Oct 2024)."
    );
  }

  complianceNotes.push(
    "Deduct once at end of FY (March) or vacancy month. Remit using PAN-based Form 26QC within 30 days (no TAN needed)."
  );
  complianceNotes.push("Issue Form 16C TDS Certificate to landlord within 15 days of filing Form 26QC.");

  return {
    isTdsApplicable: true,
    monthlyRentAmount: rent,
    totalAnnualRentPaid: totalAnnualRent,
    statutoryThresholdMonthly: SEC_194IB_MONTHLY_THRESHOLD,
    applicableRatePercent: effectiveRate,
    rawCalculatedTds: rawTds,
    isRentCapGuardActivated,
    finalTdsToDeduct: finalTds,
    netLastMonthRentPayableToLandlord: netLastMonthRent,
    complianceNotes,
  };
}

