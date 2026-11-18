/**
 * Feature 335: Post Office Monthly Income Scheme (POMIS) Joint Payout Split & Minor Guardianship Sentinel
 *
 * Statutory References:
 * - National Savings (Monthly Income Account) Scheme, 2019 (Notification G.S.R. 917(E)).
 * - Ministry of Finance Enhancement: Individual ceiling ₹9,00,000; Joint ceiling ₹15,00,000.
 *
 * Key Statutory Rules:
 * 1. Joint Account Composition: Up to 3 adults can jointly hold an account.
 * 2. Equal Share Deeming: Joint holders have equal shares in the deposit and interest.
 * 3. Individual Aggregation Cap: An individual's share across all accounts (single + shares in joint accounts)
 *    CANNOT exceed ₹9,00,000.
 * 4. Minor Account Independence: A minor account (opened by guardian or minor age >= 10 in own name)
 *    has an INDEPENDENT statutory ceiling of ₹9,00,000 that does not count towards guardian's individual limit.
 * 5. Monthly Payout & Interest: Currently 7.4% per annum, credited on monthly basis to savings account.
 * 6. Premature Exit Rules:
 *    - Before 1 year: Strictly prohibited.
 *    - 1 year to 3 years: 2% deduction from principal corpus.
 *    - 3 years to 5 years: 1% deduction from principal corpus.
 */

export type PomisAccountCategory = 'SINGLE_ADULT' | 'JOINT_2_ADULTS' | 'JOINT_3_ADULTS' | 'MINOR_ACCOUNT';

export interface PomisJointInput {
  category: PomisAccountCategory;
  depositAmount: number;
  existingSingleHoldingsHolder1: number;
  existingSingleHoldingsHolder2?: number;
  existingSingleHoldingsHolder3?: number;
  monthsElapsedAtRedemption: number; // 0 to 60
}

export interface PomisJointResult {
  isValidDeposit: boolean;
  rejectionReason?: string;
  totalDeposit: number;
  maxAllowableCeiling: number; // ₹9L or ₹15L
  holder1ShareAmount: number;
  holder2ShareAmount: number;
  holder3ShareAmount: number;
  monthlyPayoutTotal: number;
  monthlyPayoutPerHolder: number;
  annualInterestTotal: number;
  prematurePenaltyPercent: number; // 0%, 1%, or 2%
  prematurePenaltyDeduction: number;
  netPrincipalReturnedAtRedemption: number;
  notes: string[];
}

export const POMIS_SINGLE_CAP = 900000; // ₹9 Lakhs
export const POMIS_JOINT_CAP = 1500000; // ₹15 Lakhs
export const POMIS_ANNUAL_RATE = 0.074; // 7.4%

export function calculatePomisJointRules(input: PomisJointInput): PomisJointResult {
  const notes: string[] = [];
  const deposit = Math.max(0, input.depositAmount);

  const isJoint = input.category === 'JOINT_2_ADULTS' || input.category === 'JOINT_3_ADULTS';
  const maxCeiling = isJoint ? POMIS_JOINT_CAP : POMIS_SINGLE_CAP;

  // Rule 1: Minimum deposit ₹1,000 and max ceiling check
  if (deposit < 1000) {
    return {
      isValidDeposit: false,
      rejectionReason: 'Minimum POMIS deposit is ₹1,000 (in multiples of ₹1,000).',
      totalDeposit: deposit,
      maxAllowableCeiling: maxCeiling,
      holder1ShareAmount: 0,
      holder2ShareAmount: 0,
      holder3ShareAmount: 0,
      monthlyPayoutTotal: 0,
      monthlyPayoutPerHolder: 0,
      annualInterestTotal: 0,
      prematurePenaltyPercent: 0,
      prematurePenaltyDeduction: 0,
      netPrincipalReturnedAtRedemption: 0,
      notes: ['Below minimum deposit threshold.'],
    };
  }

  if (deposit > maxCeiling) {
    return {
      isValidDeposit: false,
      rejectionReason: `Deposit ₹${deposit.toLocaleString('en-IN')} exceeds statutory maximum ceiling of ₹${maxCeiling.toLocaleString('en-IN')} for ${input.category}.`,
      totalDeposit: deposit,
      maxAllowableCeiling: maxCeiling,
      holder1ShareAmount: 0,
      holder2ShareAmount: 0,
      holder3ShareAmount: 0,
      monthlyPayoutTotal: 0,
      monthlyPayoutPerHolder: 0,
      annualInterestTotal: 0,
      prematurePenaltyPercent: 0,
      prematurePenaltyDeduction: 0,
      netPrincipalReturnedAtRedemption: 0,
      notes: ['Exceeds statutory scheme ceiling.'],
    };
  }

  // Rule 2: Compute equal shares
  let holderCount = 1;
  if (input.category === 'JOINT_2_ADULTS') holderCount = 2;
  if (input.category === 'JOINT_3_ADULTS') holderCount = 3;

  const sharePerHolder = Math.round(deposit / holderCount);
  const holder1Share = sharePerHolder;
  const holder2Share = holderCount >= 2 ? sharePerHolder : 0;
  const holder3Share = holderCount >= 3 ? sharePerHolder : 0;

  // Rule 3: Individual aggregation cap of ₹9 Lakhs
  if (input.category !== 'MINOR_ACCOUNT') {
    const totalHolder1 = input.existingSingleHoldingsHolder1 + holder1Share;
    if (totalHolder1 > POMIS_SINGLE_CAP) {
      return {
        isValidDeposit: false,
        rejectionReason: `Holder 1 cumulative holdings would reach ₹${totalHolder1.toLocaleString('en-IN')}, exceeding the individual ₹9,00,000 ceiling.`,
        totalDeposit: deposit,
        maxAllowableCeiling: maxCeiling,
        holder1ShareAmount: holder1Share,
        holder2ShareAmount: holder2Share,
        holder3ShareAmount: holder3Share,
        monthlyPayoutTotal: 0,
        monthlyPayoutPerHolder: 0,
        annualInterestTotal: 0,
        prematurePenaltyPercent: 0,
        prematurePenaltyDeduction: 0,
        netPrincipalReturnedAtRedemption: 0,
        notes: ['Breaches individual ₹9L statutory aggregation limit.'],
      };
    }
  } else {
    notes.push('Minor Account: Granted independent ₹9,00,000 ceiling outside guardian personal holdings.');
  }

  // Monthly payout calculation: (Deposit * 7.4%) / 12
  const annualInterestTotal = Math.round(deposit * POMIS_ANNUAL_RATE);
  const monthlyPayoutTotal = Math.round(annualInterestTotal / 12);
  const monthlyPayoutPerHolder = Math.round(monthlyPayoutTotal / holderCount);

  // Premature exit penalty
  const months = Math.min(60, Math.max(0, input.monthsElapsedAtRedemption));
  let prematurePenaltyPercent = 0;
  let prematurePenaltyDeduction = 0;

  if (months < 12 && months > 0) {
    return {
      isValidDeposit: false,
      rejectionReason: 'Premature closure is strictly prohibited before 1 year (12 months).',
      totalDeposit: deposit,
      maxAllowableCeiling: maxCeiling,
      holder1ShareAmount: holder1Share,
      holder2ShareAmount: holder2Share,
      holder3ShareAmount: holder3Share,
      monthlyPayoutTotal,
      monthlyPayoutPerHolder,
      annualInterestTotal,
      prematurePenaltyPercent: 0,
      prematurePenaltyDeduction: 0,
      netPrincipalReturnedAtRedemption: 0,
      notes: ['Premature exit attempted before 1 year.'],
    };
  } else if (months >= 12 && months < 36) {
    prematurePenaltyPercent = 2; // 2% penalty
    prematurePenaltyDeduction = Math.round((deposit * 2) / 100);
    notes.push('Premature Exit (1-3 Years): 2% deducted from principal corpus.');
  } else if (months >= 36 && months < 60) {
    prematurePenaltyPercent = 1; // 1% penalty
    prematurePenaltyDeduction = Math.round((deposit * 1) / 100);
    notes.push('Premature Exit (3-5 Years): 1% deducted from principal corpus.');
  } else {
    notes.push('Full 5-Year maturity completed: 100% principal returned without penalty.');
  }

  const netPrincipalReturnedAtRedemption = deposit - prematurePenaltyDeduction;

  notes.push(`Equal Payout: ₹${monthlyPayoutPerHolder.toLocaleString('en-IN')}/month credited per joint holder.`);
  notes.push('Taxability: Interest is fully taxable under Income from Other Sources (no 194A TDS).');

  return {
    isValidDeposit: true,
    totalDeposit: deposit,
    maxAllowableCeiling: maxCeiling,
    holder1ShareAmount: holder1Share,
    holder2ShareAmount: holder2Share,
    holder3ShareAmount: holder3Share,
    monthlyPayoutTotal,
    monthlyPayoutPerHolder,
    annualInterestTotal,
    prematurePenaltyPercent,
    prematurePenaltyDeduction,
    netPrincipalReturnedAtRedemption,
    notes,
  };
}
