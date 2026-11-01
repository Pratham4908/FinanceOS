export interface AdvanceTaxInput {
  totalEstimatedTaxLiabilityInr: number; // e.g. ₹1,80,00, or ₹2,40,000
  tdsAlreadyDeductedInr?: number; // e.g. ₹40,000
  advanceTaxPaidSoFarInr?: number; // e.g. ₹60,000
  isPresumptiveSection44ADorADA?: boolean; // 100% due by 15th March
  currentMonthNumber?: number; // 1 to 12 (calendar month or financial year quarter)
}

export interface InstallmentSchedule {
  installmentNumber: number;
  dueDate: string;
  cumulativeTargetPct: number;
  cumulativeTargetAmountInr: number;
}

export interface AdvanceTaxReport {
  netAssessedTaxLiabilityInr: number;
  isAdvanceTaxApplicable: boolean; // Applicable if net tax > ₹10,000
  installments: InstallmentSchedule[];
  estimatedSection234cPenalInterestInr: number; // 1% simple interest per month on shortfall
  estimatedSection234bPenalInterestInr: number; // 1% per month after March 31 if < 90% paid
  nextUpcomingInstallment: InstallmentSchedule;
  complianceAdvice: string;
}

/**
 * Calculates Indian Advance Tax Installments and Penal Interest under Sections 234B & 234C.
 */
export function calculateAdvanceTax(input: AdvanceTaxInput): AdvanceTaxReport {
  const grossTax = Math.max(0, input.totalEstimatedTaxLiabilityInr);
  const tds = Math.max(0, input.tdsAlreadyDeductedInr || 0);
  const netTax = Math.max(0, grossTax - tds);
  const paid = Math.max(0, input.advanceTaxPaidSoFarInr || 0);

  const isApplicable = netTax >= 10000;
  const isPresumptive = input.isPresumptiveSection44ADorADA === true;

  const installments: InstallmentSchedule[] = isPresumptive
    ? [
        {
          installmentNumber: 1,
          dueDate: "15th March",
          cumulativeTargetPct: 100,
          cumulativeTargetAmountInr: netTax,
        },
      ]
    : [
        {
          installmentNumber: 1,
          dueDate: "15th June",
          cumulativeTargetPct: 15,
          cumulativeTargetAmountInr: Math.round(netTax * 0.15),
        },
        {
          installmentNumber: 2,
          dueDate: "15th September",
          cumulativeTargetPct: 45,
          cumulativeTargetAmountInr: Math.round(netTax * 0.45),
        },
        {
          installmentNumber: 3,
          dueDate: "15th December",
          cumulativeTargetPct: 75,
          cumulativeTargetAmountInr: Math.round(netTax * 0.75),
        },
        {
          installmentNumber: 4,
          dueDate: "15th March",
          cumulativeTargetPct: 100,
          cumulativeTargetAmountInr: netTax,
        },
      ];

  // Penal interest calculations under 234C (1% per month for 3 months per quarter shortfall)
  let sec234cInterest = 0;
  if (isApplicable && paid < netTax * 0.9) {
    const shortfall = Math.max(0, netTax - paid);
    sec234cInterest = Math.round(shortfall * 0.01 * 3);
  }

  // Section 234B interest (if less than 90% of assessed tax is paid by 31st March)
  let sec234bInterest = 0;
  if (isApplicable && paid < netTax * 0.9) {
    const shortfallB = Math.max(0, netTax - paid);
    sec234bInterest = Math.round(shortfallB * 0.01 * 3); // 3 months default till July filing
  }

  const nextInstallment = installments[installments.length - 1];

  let advice = "";
  if (!isApplicable) {
    advice = "Net tax liability is below ₹10,000 threshold. Advance tax is not mandatory.";
  } else if (isPresumptive) {
    advice = "Under Section 44AD/44ADA, you are required to pay 100% advance tax in a single installment by 15th March.";
  } else {
    advice = "Pay installments on or before quarterly due dates to completely eliminate Section 234C penal interest.";
  }

  return {
    netAssessedTaxLiabilityInr: netTax,
    isAdvanceTaxApplicable: isApplicable,
    installments,
    estimatedSection234cPenalInterestInr: sec234cInterest,
    estimatedSection234bPenalInterestInr: sec234bInterest,
    nextUpcomingInstallment: nextInstallment,
    complianceAdvice: advice,
  };
}

