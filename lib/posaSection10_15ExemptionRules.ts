/**
 * Feature 324: Post Office Savings Account (POSA) ₹3,500 / ₹7,000 Section 10(15)(i) Interest Exemption Engine
 *
 * Statutory References:
 * - Section 10(15)(i) of the Income-tax Act, 1961.
 * - Ministry of Finance Notification No. S.O. 1435(E) & S.O. 1436(E) dated 09.06.1989.
 * - Section 80TTA & Section 80TTB of the Income-tax Act, 1961.
 *
 * Key Statutory Rules:
 * 1. Statutory Exemption under Section 10(15)(i):
 *    - Individual Account: Interest exempt up to ₹3,500 per financial year.
 *    - Joint Account: Interest exempt up to ₹7,000 per financial year.
 * 2. Relationship with Section 80TTA / 80TTB:
 *    - Exemption under Section 10(15)(i) is applied FIRST at the gross income level.
 *    - Any surplus POSA interest exceeding ₹3,500 / ₹7,000 is still eligible for deduction
 *      under Section 80TTA (up to ₹10,000 for non-seniors) or Section 80TTB (up to ₹50,000 for seniors).
 * 3. Compounding & Payout: Currently 4.0% per annum, calculated on minimum monthly balance between
 *    the 10th and last day of each month, credited annually on March 31.
 */

export interface PosaInterestInput {
  accountType: 'INDIVIDUAL' | 'JOINT';
  totalPosaInterestEarned: number;
  bankSavingsInterestEarned: number;
  taxpayerAge: number;
  isResident: boolean;
  marginalTaxRate: number; // e.g. 0.30
}

export interface PosaInterestResult {
  accountType: 'INDIVIDUAL' | 'JOINT';
  totalPosaInterest: number;
  section10_15_Limit: number; // ₹3,500 or ₹7,000
  section10_15_ExemptAmount: number;
  residualPosaInterest: number;
  totalSavingsInterestFor80T: number;
  section80Applied: '80TTB' | '80TTA';
  section80DeductionLimit: number;
  section80DeductionAmount: number;
  totalTaxFreeInterest: number;
  taxableInterestRemaining: number;
  taxSaved: number;
  notes: string[];
}

export function calculatePosaExemptionAndShelter(input: PosaInterestInput): PosaInterestResult {
  const notes: string[] = [];
  const posaInterest = Math.max(0, input.totalPosaInterestEarned);
  const bankInterest = Math.max(0, input.bankSavingsInterestEarned);

  // Step 1: Section 10(15)(i) primary exemption
  const limit10_15 = input.accountType === 'JOINT' ? 7000 : 3500;
  const exempt10_15 = Math.min(posaInterest, limit10_15);
  const residualPosa = posaInterest - exempt10_15;

  notes.push(
    `Section 10(15)(i) Primary Exemption: ₹${exempt10_15.toLocaleString('en-IN')} is 100% exempt from total income for ${input.accountType.toLowerCase()} POSA account.`,
  );

  // Step 2: Combine residual POSA interest with Bank savings interest for 80TTA/80TTB
  const totalSavingsFor80T = residualPosa + bankInterest;
  const isSenior = input.taxpayerAge >= 60 && input.isResident;
  const section80Applied: '80TTB' | '80TTA' = isSenior ? '80TTB' : '80TTA';
  const sec80Limit = isSenior ? 50000 : 10000;

  const sec80Deduction = Math.min(totalSavingsFor80T, sec80Limit);
  const taxableRemaining = Math.max(0, totalSavingsFor80T - sec80Deduction);

  const totalTaxFree = exempt10_15 + sec80Deduction;
  const taxSaved = Math.round(totalTaxFree * input.marginalTaxRate * 1.04); // including 4% cess

  notes.push(
    `Secondary Shield under Section ${section80Applied}: ₹${sec80Deduction.toLocaleString('en-IN')} deducted from remaining savings interest.`,
  );
  if (taxableRemaining === 0) {
    notes.push('Zero taxable savings interest: 100% of interest income successfully sheltered.');
  } else {
    notes.push(
      `Residual ₹${taxableRemaining.toLocaleString('en-IN')} remains taxable at ${input.marginalTaxRate * 100}% slab rate.`,
    );
  }

  return {
    accountType: input.accountType,
    totalPosaInterest: posaInterest,
    section10_15_Limit: limit10_15,
    section10_15_ExemptAmount: exempt10_15,
    residualPosaInterest: residualPosa,
    totalSavingsInterestFor80T: totalSavingsFor80T,
    section80Applied,
    section80DeductionLimit: sec80Limit,
    section80DeductionAmount: sec80Deduction,
    totalTaxFreeInterest: totalTaxFree,
    taxableInterestRemaining: taxableRemaining,
    taxSaved,
    notes,
  };
}
