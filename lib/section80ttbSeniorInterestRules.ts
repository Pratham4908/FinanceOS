/**
 * Feature 318: Senior Citizen Section 80TTB ₹50,000 Interest Income Shelter & Co-operative Bank Validator
 *
 * Statutory Reference: Section 80TTB of the Income-tax Act, 1961 (inserted by Finance Act, 2018).
 *
 * Key Statutory Rules:
 * 1. Eligibility: Resident individual who is of the age of 60 years or more at any time
 *    during the previous financial year. (Non-residents cannot claim Section 80TTB).
 * 2. Deductible Ceiling: Up to ₹50,000 or actual interest income, whichever is less.
 * 3. Qualified Interest Sources:
 *    - Bank deposits (Savings Accounts, Term Deposits, Fixed Deposits, Recurring Deposits).
 *    - Co-operative society engaged in banking / co-operative land mortgage banks.
 *    - Post Office deposits (Senior Citizen Savings Scheme, POMIS, Time Deposits, Savings Account).
 * 4. Non-Eligible Sources:
 *    - Corporate debentures/bonds, NBFC deposits, peer-to-peer lending, mutual funds.
 * 5. Section 80TTA Mutually Exclusive: Under Section 80TTA(2), a senior citizen claiming
 *    Section 80TTB cannot claim Section 80TTA.
 * 6. Non-Senior Citizens: Can only claim Section 80TTA (max ₹10,000, savings accounts ONLY,
 *    no FD/RD interest eligible).
 */

export interface InterestIncomeBreakdown {
  bankSavingsInterest: number;
  bankFdRdInterest: number;
  coopBankInterest: number;
  postOfficeInterest: number; // SCSS, POTD, POMIS, PO Savings
  corporateNbfcInterest: number; // Ineligible
}

export interface Section80ttbInput {
  ageYears: number;
  isResident: boolean;
  breakdown: InterestIncomeBreakdown;
  taxSlabRate: number; // e.g. 0.20 or 0.30
}

export interface Section80ttbResult {
  isSeniorCitizen: boolean;
  sectionApplied: '80TTB' | '80TTA' | 'NONE';
  totalInterestIncome: number;
  eligibleInterestIncome: number;
  ineligibleInterestIncome: number;
  deductibleAmount: number;
  taxableInterestRemaining: number;
  taxSaved: number;
  tdsThreshold194a: number; // ₹50k for senior, ₹40k for non-senior
  notes: string[];
}

export function calculateSection80ttbOr80tta(input: Section80ttbInput): Section80ttbResult {
  const notes: string[] = [];
  const b = input.breakdown;
  const totalInterestIncome =
    b.bankSavingsInterest +
    b.bankFdRdInterest +
    b.coopBankInterest +
    b.postOfficeInterest +
    b.corporateNbfcInterest;

  const isSenior = input.ageYears >= 60 && input.isResident;

  if (input.ageYears >= 60 && !input.isResident) {
    notes.push('Non-resident senior citizens are NOT eligible for Section 80TTB; evaluated under Section 80TTA.');
  }

  if (isSenior) {
    // Senior Citizen -> Section 80TTB applies
    // Eligible: Bank savings + Bank FD/RD + Co-op + Post office
    const eligibleInterestIncome =
      b.bankSavingsInterest + b.bankFdRdInterest + b.coopBankInterest + b.postOfficeInterest;
    const ineligibleInterestIncome = b.corporateNbfcInterest;

    const deductibleAmount = Math.min(50000, eligibleInterestIncome);
    const taxableInterestRemaining = totalInterestIncome - deductibleAmount;
    const taxSaved = Math.round(deductibleAmount * input.taxSlabRate * 1.04); // including 4% cess

    notes.push('Section 80TTB applied: Resident senior citizen entitled to ₹50,000 deduction on savings & term deposits.');
    if (b.corporateNbfcInterest > 0) {
      notes.push(
        `₹${b.corporateNbfcInterest.toLocaleString('en-IN')} from NBFC/corporate deposits is ineligible for 80TTB deduction.`,
      );
    }

    return {
      isSeniorCitizen: true,
      sectionApplied: '80TTB',
      totalInterestIncome,
      eligibleInterestIncome,
      ineligibleInterestIncome,
      deductibleAmount,
      taxableInterestRemaining,
      taxSaved,
      tdsThreshold194a: 50000,
      notes,
    };
  } else {
    // Non-senior citizen or NRI -> Section 80TTA applies (Savings accounts only, max ₹10k)
    const eligibleInterestIncome = b.bankSavingsInterest; // FD/RD/Coop term deposits excluded from 80TTA
    const ineligibleInterestIncome =
      b.bankFdRdInterest + b.coopBankInterest + b.postOfficeInterest + b.corporateNbfcInterest;

    const deductibleAmount = Math.min(10000, eligibleInterestIncome);
    const taxableInterestRemaining = totalInterestIncome - deductibleAmount;
    const taxSaved = Math.round(deductibleAmount * input.taxSlabRate * 1.04);

    notes.push('Section 80TTA applied: Non-senior citizen deduction capped at ₹10,000 on savings account interest only.');
    if (b.bankFdRdInterest > 0) {
      notes.push('Term/FD interest is strictly ineligible under Section 80TTA.');
    }

    return {
      isSeniorCitizen: false,
      sectionApplied: '80TTA',
      totalInterestIncome,
      eligibleInterestIncome,
      ineligibleInterestIncome,
      deductibleAmount,
      taxableInterestRemaining,
      taxSaved,
      tdsThreshold194a: 40000,
      notes,
    };
  }
}
