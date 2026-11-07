/**
 * Feature 298: National Savings Certificate (NSC) 8th Issue Accrued Interest Deemed Reinvestment Matrix
 * 
 * Statutory Post Office / CBDT Income Tax Provisions:
 * - Scheme: National Savings Certificate (VIII Issue).
 * - Tenure: 5 years (60 months).
 * - Current Annual Interest Rate: 7.7% compounded annually, payable at maturity.
 * - Initial Deposit: Qualifies for Section 80C deduction in the year of purchase (up to ₹1,50,000 cap).
 * - Section 80C Deemed Reinvestment Rule (CBDT Circular):
 *   - The interest accruing annually in Years 1, 2, 3, and 4 is deemed to be reinvested into NSC on behalf of the investor!
 *   - Therefore, this accrued interest in Years 1-4 qualifies for a FRESH deduction under Section 80C
 *     in each respective financial year!
 *   - In Year 5 (the year of maturity), the interest accrued is paid out to the investor along with the principal.
 *     It is NOT reinvested, and therefore Year 5 interest does NOT qualify for Section 80C deduction.
 * - Tax Accounting:
 *   - Assessee must declare the annual accrued interest as "Income from Other Sources" in each year's ITR.
 *   - For Years 1-4, the assessee simultaneously claims an equal amount under Section 80C (subject to overall ₹1.5L ceiling),
 *     making it virtually tax-neutral if 80C room exists.
 *   - In Year 5, the entire final year interest is taxable at applicable slab rates.
 */

export interface NscAnnualAccrualSchedule {
  yearNumber: number; // 1 to 5
  openingBalance: number;
  interestAccruedDuringYear: number;
  closingBalance: number;
  isEligibleForSection80CReinvestment: boolean;
  eligible80cAmount: number;
  taxableUnderOtherSourcesAmount: number;
}

export interface NscAccrualResult {
  principalDeposit: number;
  annualInterestRatePercent: number;
  tenureYears: number;
  totalMaturityPayout: number;
  totalInterestEarned: number;
  schedule: NscAnnualAccrualSchedule[];
  totalEligible80cReinvestmentYears1To4: number;
  taxableMaturityYear5Interest: number;
  taxAdvisory: string[];
}

export const NSC_CURRENT_ANNUAL_RATE = 7.7; // 7.7% p.a.
export const NSC_TENURE_YEARS = 5;

export function generateNscAccrualSchedule(principalDeposit: number): NscAccrualResult {
  const principal = Math.max(1000, principalDeposit);
  const rate = NSC_CURRENT_ANNUAL_RATE / 100;

  const schedule: NscAnnualAccrualSchedule[] = [];
  let currentBalance = principal;
  let totalEligible80c = 0;
  let year5Interest = 0;

  for (let year = 1; year <= NSC_TENURE_YEARS; year++) {
    const opening = currentBalance;
    const interest = Math.round(opening * rate);
    const closing = opening + interest;

    const isReinvested = year < NSC_TENURE_YEARS; // Years 1 to 4 only
    const eligible80c = isReinvested ? interest : 0;

    if (isReinvested) {
      totalEligible80c += eligible80c;
    } else {
      year5Interest = interest;
    }

    schedule.push({
      yearNumber: year,
      openingBalance: opening,
      interestAccruedDuringYear: interest,
      closingBalance: closing,
      isEligibleForSection80CReinvestment: isReinvested,
      eligible80cAmount: eligible80c,
      taxableUnderOtherSourcesAmount: interest,
    });

    currentBalance = closing;
  }

  const totalInterest = currentBalance - principal;

  const taxAdvisory: string[] = [
    `Initial investment of ₹${principal.toLocaleString("en-IN")} is claimable under Section 80C in Year 1.`,
    `Years 1-4 accrued interest (Total ₹${totalEligible80c.toLocaleString(
      "en-IN"
    )}) is deemed reinvested and claimable under Section 80C.`,
    `Year 5 interest of ₹${year5Interest.toLocaleString(
      "en-IN"
    )} is paid out at maturity and cannot be claimed under Section 80C; fully taxable under 'Income from Other Sources'.`,
    "Must report annual accrued interest under Schedule OS in each year's ITR on accrual basis.",
  ];

  return {
    principalDeposit: principal,
    annualInterestRatePercent: NSC_CURRENT_ANNUAL_RATE,
    tenureYears: NSC_TENURE_YEARS,
    totalMaturityPayout: currentBalance,
    totalInterestEarned: totalInterest,
    schedule,
    totalEligible80cReinvestmentYears1To4: totalEligible80c,
    taxableMaturityYear5Interest: year5Interest,
    taxAdvisory,
  };
}

