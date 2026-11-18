/**
 * Feature 362: Section 80P Co-Operative Societies 100% Statutory Tax Relief Engine
 *
 * Statutory References:
 * - Section 80P of the Income-tax Act, 1961.
 * - Supreme Court Landmark Ruling in Mavilayi Service Co-operative Bank Ltd. vs. CIT (2021).
 * - Section 80P(4) (Exclusion of Commercial Co-operative Banks holding RBI Banking Licences).
 *
 * Key Statutory Rules:
 * 1. 100% Tax Holiday on Priority Activities (Section 80P(2)(a)):
 *    - Providing credit facilities to members (PACS / PCARDB).
 *    - Marketing of agricultural produce grown by members.
 *    - Purchase of agricultural inputs / seeds for supply to members.
 *    - Cottage industry operations.
 *    - Collective fishing and allied activities of members.
 * 2. 100% Deduction on Inter-Cooperative Inflows (Section 80P(2)(d)):
 *    - Whole of interest or dividend income derived by a cooperative society from its investments
 *      with ANY OTHER cooperative society is 100% deductible!
 * 3. General Income Floor (Section 80P(2)(c)):
 *    - Consumer cooperative societies: Up to ₹1,00,000 general profit deduction.
 *    - Other cooperative societies: Up to ₹50,000 general profit deduction.
 * 4. Section 80P(4) Bar: Commercial Urban Co-operative Banks (UCBs) regulated by RBI under the Banking
 *    Regulation Act, 1949 are legally excluded from Section 80P benefits.
 */

export type CooperativeCategory =
  | 'PRIMARY_AGRI_CREDIT_SOCIETY_PACS'
  | 'AGRI_MARKETING_OR_INPUTS_COOPERATIVE'
  | 'COTTAGE_INDUSTRY_COOPERATIVE'
  | 'CONSUMER_COOPERATIVE_SOCIETY'
  | 'COMMERCIAL_URBAN_COOPERATIVE_BANK';

export interface Section80pInput {
  cooperativeCategory: CooperativeCategory;
  isRegisteredCooperativeSociety: boolean;
  memberPriorityBusinessProfits: number; // e.g. Credit to members, marketing agri produce
  interCooperativeInterestAndDividends: number; // 80P(2)(d)
  otherNonPriorityBusinessProfits: number;
  corporateTaxRatePercent: number; // e.g. 22% (Section 115BAD)
}

export interface Section80pResult {
  isEligible: boolean;
  disqualificationReason?: string;
  memberPriorityProfitsDeduction: number; // 100% under 80P(2)(a)
  interCooperativeInvestmentDeduction: number; // 100% under 80P(2)(d)
  generalExemptionDeduction: number; // ₹50k or ₹1L under 80P(2)(c)
  totalApprovedSection80pDeduction: number;
  residualTaxableIncome: number;
  taxSaved: number;
  effectiveTaxLiability: number;
  notes: string[];
}

export function calculateSection80pTaxRelief(input: Section80pInput): Section80pResult {
  const notes: string[] = [];
  const taxRate = (input.corporateTaxRatePercent || 22) / 100;

  // Rule 1: Exclusion of commercial cooperative banks under Section 80P(4)
  if (input.cooperativeCategory === 'COMMERCIAL_URBAN_COOPERATIVE_BANK') {
    const totalProfits =
      input.memberPriorityBusinessProfits +
      input.interCooperativeInterestAndDividends +
      input.otherNonPriorityBusinessProfits;
    return {
      isEligible: false,
      disqualificationReason:
        'Section 80P(4) explicitly excludes commercial co-operative banks operating under RBI Banking Regulation Act licences.',
      memberPriorityProfitsDeduction: 0,
      interCooperativeInvestmentDeduction: 0,
      generalExemptionDeduction: 0,
      totalApprovedSection80pDeduction: 0,
      residualTaxableIncome: totalProfits,
      taxSaved: 0,
      effectiveTaxLiability: Math.round(totalProfits * taxRate),
      notes: ['Section 80P(4) statutory bank exclusion.'],
    };
  }

  // Priority activity 100% deduction
  let priorityDeduction = 0;
  if (
    input.cooperativeCategory === 'PRIMARY_AGRI_CREDIT_SOCIETY_PACS' ||
    input.cooperativeCategory === 'AGRI_MARKETING_OR_INPUTS_COOPERATIVE' ||
    input.cooperativeCategory === 'COTTAGE_INDUSTRY_COOPERATIVE'
  ) {
    priorityDeduction = Math.max(0, input.memberPriorityBusinessProfits);
    notes.push(
      `Section 80P(2)(a) 100% Relief: ₹${priorityDeduction.toLocaleString('en-IN')} member-oriented priority profits fully exempt.`,
    );
  }

  // Inter-cooperative investment deduction 100% under 80P(2)(d)
  const interCoopDeduction = Math.max(0, input.interCooperativeInterestAndDividends);
  if (interCoopDeduction > 0) {
    notes.push(
      `Section 80P(2)(d) 100% Deduction: ₹${interCoopDeduction.toLocaleString('en-IN')} interest/dividends from other co-operatives.`,
    );
  }

  // General deduction under 80P(2)(c)
  let generalLimit = 50000; // ₹50,000 for general cooperatives
  if (input.cooperativeCategory === 'CONSUMER_COOPERATIVE_SOCIETY') {
    generalLimit = 100000; // ₹1,00,000 for consumer cooperatives
  }
  const generalDeduction = Math.min(
    Math.max(0, input.otherNonPriorityBusinessProfits),
    generalLimit,
  );

  const totalDeduction = priorityDeduction + interCoopDeduction + generalDeduction;
  const totalIncome =
    input.memberPriorityBusinessProfits +
    input.interCooperativeInterestAndDividends +
    input.otherNonPriorityBusinessProfits;
  const residualTaxable = Math.max(0, totalIncome - totalDeduction);
  const taxSaved = totalDeduction * taxRate;
  const taxPayable = residualTaxable * taxRate;

  return {
    isEligible: true,
    memberPriorityProfitsDeduction: Math.round(priorityDeduction),
    interCooperativeInvestmentDeduction: Math.round(interCoopDeduction),
    generalExemptionDeduction: Math.round(generalDeduction),
    totalApprovedSection80pDeduction: Math.round(totalDeduction),
    residualTaxableIncome: Math.round(residualTaxable),
    taxSaved: Math.round(taxSaved),
    effectiveTaxLiability: Math.round(taxPayable),
    notes,
  };
}
