/**
 * Feature 227: Section 194-IB Monthly Rent Exceeding ₹50,000 2% TDS Sentinel (Reduced from 5% under Budget 2024)
 * Reference: Section 194-IB of Income Tax Act 1961, Finance (No. 2) Act 2024 (2% rate w.e.f. Oct 1, 2024), Form 26QC.
 */

export interface Section194ibInput {
  monthlyRentAmount: number;
  monthsOccupiedInFy: number; // typically 12 or less
  landlordHasPan: boolean;
  paymentDateIso?: string; // To check whether Oct 1, 2024 reduced 2% rate applies
  lastMonthRentPayableAmount?: number; // Used for Section 194-IB(4) cap
}

export interface Section194ibResult {
  isTdsApplicable: boolean;
  monthlyThreshold: number; // ₹50,000
  totalAnnualRentPaid: number;
  statutoryTdsRatePercent: number; // 2% post Oct 1, 2024 (was 5% prior), 20% without PAN
  grossCalculatedTds: number;
  isSection194ib4CapApplied: boolean; // Cannot exceed rent for the last month
  finalTdsDeductibleAmount: number;
  netPayableToLandlordInLastMonth: number;
  formType: "Form 26QC (PAN-based, No TAN Required)";
  complianceGuidance: string;
}

const MONTHLY_RENT_THRESHOLD = 50000;

export function calculateSection194ibRentTds(input: Section194ibInput): Section194ibResult {
  const {
    monthlyRentAmount,
    monthsOccupiedInFy,
    landlordHasPan,
    lastMonthRentPayableAmount = monthlyRentAmount,
  } = input;

  const isApplicable = monthlyRentAmount > MONTHLY_RENT_THRESHOLD;
  const totalRent = monthlyRentAmount * monthsOccupiedInFy;

  if (!isApplicable) {
    return {
      isTdsApplicable: false,
      monthlyThreshold: MONTHLY_RENT_THRESHOLD,
      totalAnnualRentPaid: totalRent,
      statutoryTdsRatePercent: 0,
      grossCalculatedTds: 0,
      isSection194ib4CapApplied: false,
      finalTdsDeductibleAmount: 0,
      netPayableToLandlordInLastMonth: lastMonthRentPayableAmount,
      formType: "Form 26QC (PAN-based, No TAN Required)",
      complianceGuidance: `Monthly rent of ₹${monthlyRentAmount.toLocaleString()} does not exceed the ₹50,000 threshold. Section 194-IB TDS is not applicable.`,
    };
  }

  // Budget 2024: Rate reduced from 5% to 2% w.e.f. 1st October 2024.
  // If landlord does not have PAN, Section 206AA dictates 20%.
  const rate = landlordHasPan ? 2.0 : 20.0;
  const rawTds = Math.round((totalRent * rate) / 100);

  // Section 194-IB(4) Statutory Cap: "Provided that where the tax is required to be deducted at 20%
  // under section 206AA, such deduction shall not exceed the amount of rent payable for the last month of the previous year or the last month of the tenancy"
  let finalTds = rawTds;
  let isCapped = false;

  if (!landlordHasPan && rawTds > lastMonthRentPayableAmount) {
    finalTds = lastMonthRentPayableAmount;
    isCapped = true;
  }

  const netPayableLastMonth = Math.max(0, lastMonthRentPayableAmount - finalTds);

  return {
    isTdsApplicable: true,
    monthlyThreshold: MONTHLY_RENT_THRESHOLD,
    totalAnnualRentPaid: totalRent,
    statutoryTdsRatePercent: rate,
    grossCalculatedTds: rawTds,
    isSection194ib4CapApplied: isCapped,
    finalTdsDeductibleAmount: finalTds,
    netPayableToLandlordInLastMonth: netPayableLastMonth,
    formType: "Form 26QC (PAN-based, No TAN Required)",
    complianceGuidance: !landlordHasPan
      ? isCapped
        ? `Landlord lacks PAN: 20% TDS (₹${rawTds.toLocaleString()}) capped to last month rent (₹${lastMonthRentPayableAmount.toLocaleString()}) under Section 194-IB(4) proviso!`
        : `Landlord lacks PAN: 20% TDS (₹${finalTds.toLocaleString()}) withheld under Section 206AA.`
      : `Budget 2024 updated rate: 2.0% TDS (₹${finalTds.toLocaleString()}) deducted in last month of FY/tenancy on annual rent of ₹${totalRent.toLocaleString()}. File Form 26QC within 30 days. No TAN needed.`,
  };
}

