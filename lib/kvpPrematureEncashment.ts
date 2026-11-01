/**
 * Feature 204: Kisan Vikas Patra (KVP) Premature Encashment Schedule & Locking Rules
 * Reference: Kisan Vikas Patra Scheme 2019, Department of Economic Affairs, Ministry of Finance.
 */

export interface KvpEncashmentInput {
  depositAmount: number;
  monthsCompleted: number; // Maturity is 115 months (9 yrs 7 months) at 7.5% p.a.
  isCourtOrderOrHolderDeath: boolean;
}

export interface KvpEncashmentResult {
  isEncashmentPermitted: boolean;
  mandatoryLockinMonths: number; // 30 months (2 years 6 months)
  encashmentValuePerThousand: number;
  grossPayableAmount: number;
  totalInterestEarned: number;
  tdsApplicable: boolean; // Section 194A does NOT apply to post office KVP, no TDS!
  taxableUnderHead: string; // Taxable on accrual basis under Other Sources
  statutoryReason: string;
}

// Statutory KVP encashment table per ₹1,000 denomination (KVP 2019 rules for 7.5% p.a.):
const KVP_SLAB_TABLE: Array<{ minMonths: number; maxMonths: number; valuePer1000: number }> = [
  { minMonths: 30, maxMonths: 35, valuePer1000: 1154 },
  { minMonths: 36, maxMonths: 41, valuePer1000: 1211 },
  { minMonths: 42, maxMonths: 47, valuePer1000: 1271 },
  { minMonths: 48, maxMonths: 53, valuePer1000: 1334 },
  { minMonths: 54, maxMonths: 59, valuePer1000: 1401 },
  { minMonths: 60, maxMonths: 65, valuePer1000: 1470 },
  { minMonths: 66, maxMonths: 71, valuePer1000: 1543 },
  { minMonths: 72, maxMonths: 77, valuePer1000: 1620 },
  { minMonths: 78, maxMonths: 83, valuePer1000: 1701 },
  { minMonths: 84, maxMonths: 89, valuePer1000: 1785 },
  { minMonths: 90, maxMonths: 95, valuePer1000: 1874 },
  { minMonths: 96, maxMonths: 101, valuePer1000: 1967 },
  { minMonths: 102, maxMonths: 107, valuePer1000: 2065 },
  { minMonths: 108, maxMonths: 114, valuePer1000: 2167 },
  { minMonths: 115, maxMonths: 9999, valuePer1000: 2000 }, // Full doubling at 115 months maturity!
];

export function evaluateKvpPrematureEncashment(input: KvpEncashmentInput): KvpEncashmentResult {
  const { depositAmount, monthsCompleted, isCourtOrderOrHolderDeath } = input;

  // Case 1: Before 30 months (2.5 years lock-in)
  if (monthsCompleted < 30 && !isCourtOrderOrHolderDeath) {
    return {
      isEncashmentPermitted: false,
      mandatoryLockinMonths: 30,
      encashmentValuePerThousand: 1000,
      grossPayableAmount: depositAmount,
      totalInterestEarned: 0,
      tdsApplicable: false,
      taxableUnderHead: "N/A",
      statutoryReason:
        "Premature encashment strictly prohibited before 2 years 6 months (30 months) under KVP Rules 2019, except on court order or death of account holder.",
    };
  }

  // Case 2: Special premature under 30 months due to court order or death
  if (monthsCompleted < 30 && isCourtOrderOrHolderDeath) {
    // POSB savings rate applied (4.0% p.a. simple interest)
    const yearsFraction = monthsCompleted / 12;
    const interest = Math.round(depositAmount * 0.04 * yearsFraction);
    return {
      isEncashmentPermitted: true,
      mandatoryLockinMonths: 30,
      encashmentValuePerThousand: 1000,
      grossPayableAmount: depositAmount + interest,
      totalInterestEarned: interest,
      tdsApplicable: false,
      taxableUnderHead: "Income from Other Sources",
      statutoryReason:
        "Special premature encashment sanctioned under death/court order exception before lock-in. Interest settled at POSA rate (4% p.a.).",
    };
  }

  // Case 3: Maturity (>= 115 months) -> Exactly doubles
  if (monthsCompleted >= 115) {
    const doubledAmount = depositAmount * 2;
    return {
      isEncashmentPermitted: true,
      mandatoryLockinMonths: 0,
      encashmentValuePerThousand: 2000,
      grossPayableAmount: doubledAmount,
      totalInterestEarned: depositAmount,
      tdsApplicable: false,
      taxableUnderHead: "Income from Other Sources",
      statutoryReason:
        "KVP completed full 115-month term! Investment has exactly doubled. Zero TDS deducted at source by Post Office.",
    };
  }

  // Case 4: Premature encashment after 30 months lock-in as per statutory table
  const matchingSlab = KVP_SLAB_TABLE.find(
    (s) => monthsCompleted >= s.minMonths && monthsCompleted <= s.maxMonths
  ) || { valuePer1000: 1154 };

  const multiplier = depositAmount / 1000;
  const grossPayable = Math.round(multiplier * matchingSlab.valuePer1000);
  const interestEarned = grossPayable - depositAmount;

  return {
    isEncashmentPermitted: true,
    mandatoryLockinMonths: 0,
    encashmentValuePerThousand: matchingSlab.valuePer1000,
    grossPayableAmount: grossPayable,
    totalInterestEarned: interestEarned,
    tdsApplicable: false, // KVP exempt from 194A TDS at source
    taxableUnderHead: "Income from Other Sources",
    statutoryReason: `Encashment authorized under statutory 6-month slab (${monthsCompleted} months completed). Value: ₹${matchingSlab.valuePer1000} per ₹1,000 denomination. Zero TDS at source.`,
  };
}
