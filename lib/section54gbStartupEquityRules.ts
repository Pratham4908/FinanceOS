/**
 * Feature 338: Section 54GB Capital Gains Exemption for Investment in Eligible Start-Up Equity Shares
 *
 * Statutory References:
 * - Section 54GB of the Income-tax Act, 1961.
 * - DPIIT Notification & Section 80-IAC (Definition of Eligible Start-up).
 *
 * Key Statutory Rules:
 * 1. Eligible Assessee: Individual or Hindu Undivided Family (HUF).
 * 2. Transferred Asset: Long-term capital asset being a residential property (house or plot of land).
 * 3. Eligible Reinvestment: Subscription in equity shares of an eligible company/start-up before
 *    the ITR filing due date under Section 139(1).
 * 4. Shareholding Threshold: Assessee must hold > 25% share capital or voting rights in the start-up.
 * 5. Asset Utilization Mandate: The start-up must utilize the subscribed amount to purchase NEW
 *    plant and machinery within 1 year from the date of subscription.
 * 6. Proportional Exemption Formula:
 *    - If Cost of New Plant/Machinery >= Net Consideration => 100% LTCG exempt.
 *    - If Cost of New Plant/Machinery < Net Consideration => Exemption = LTCG * (Machinery Cost / Net Consideration).
 * 7. Lock-in Period: 5 years for equity shares; 5 years for new machinery (3 years for computers/software).
 */

export interface Section54gbInput {
  isResidentialPropertyTransfer: boolean;
  netSaleConsideration: number;
  longTermCapitalGain: number;
  equitySharesSubscriptionAmount: number;
  shareholdingPercentageAfterSubscription: number; // Must be > 25%
  isStartUpEligibleUnder80Iac: boolean;
  utilizedForNewMachineryWithin1Year: number;
}

export interface Section54gbResult {
  isEligible: boolean;
  disqualificationReason?: string;
  netConsideration: number;
  longTermCapitalGain: number;
  utilizedForMachinery: number;
  exemptCapitalGain: number;
  taxableCapitalGain: number;
  is100PercentExempt: boolean;
  notes: string[];
}

export function calculateSection54gbExemption(input: Section54gbInput): Section54gbResult {
  const notes: string[] = [];
  const netCons = Math.max(0, input.netSaleConsideration);
  const ltcg = Math.max(0, input.longTermCapitalGain);
  const utilized = Math.max(0, input.utilizedForNewMachineryWithin1Year);

  // Rule 1: Must be residential property transfer
  if (!input.isResidentialPropertyTransfer) {
    return {
      isEligible: false,
      disqualificationReason:
        'Section 54GB applies exclusively to transfer of a residential property (house or plot of land). Commercial assets are ineligible.',
      netConsideration: netCons,
      longTermCapitalGain: ltcg,
      utilizedForMachinery: 0,
      exemptCapitalGain: 0,
      taxableCapitalGain: ltcg,
      is100PercentExempt: false,
      notes: ['Ineligible asset class.'],
    };
  }

  // Rule 2: Start-up eligibility
  if (!input.isStartUpEligibleUnder80Iac) {
    return {
      isEligible: false,
      disqualificationReason:
        'Company must be an eligible start-up certified under Section 80-IAC by DPIIT.',
      netConsideration: netCons,
      longTermCapitalGain: ltcg,
      utilizedForMachinery: 0,
      exemptCapitalGain: 0,
      taxableCapitalGain: ltcg,
      is100PercentExempt: false,
      notes: ['Start-up not certified under Section 80-IAC.'],
    };
  }

  // Rule 3: Shareholding must exceed 25%
  if (input.shareholdingPercentageAfterSubscription <= 25) {
    return {
      isEligible: false,
      disqualificationReason: `Taxpayer holds ${input.shareholdingPercentageAfterSubscription}% voting rights. Section 54GB mandates holding more than 25% share capital or voting rights.`,
      netConsideration: netCons,
      longTermCapitalGain: ltcg,
      utilizedForMachinery: 0,
      exemptCapitalGain: 0,
      taxableCapitalGain: ltcg,
      is100PercentExempt: false,
      notes: ['Failed > 25% voting power statutory prerequisite.'],
    };
  }

  // Rule 4: Proportional exemption formula based on machinery utilization
  let exemptCapitalGain = 0;
  if (netCons === 0) {
    exemptCapitalGain = 0;
  } else if (utilized >= netCons) {
    exemptCapitalGain = ltcg;
    notes.push('100% Capital Gain exempt: New plant & machinery cost equals or exceeds net consideration.');
  } else {
    exemptCapitalGain = Math.round((ltcg * utilized) / netCons);
    notes.push(
      `Proportional exemption applied: LTCG * (Machinery Cost ₹${utilized.toLocaleString('en-IN')} / Net Consideration ₹${netCons.toLocaleString('en-IN')}).`,
    );
  }

  exemptCapitalGain = Math.min(exemptCapitalGain, ltcg);
  const taxableCapitalGain = ltcg - exemptCapitalGain;

  notes.push('Statutory Lock-in: Equity shares and new machinery locked for 5 years (3 years for computers).');

  return {
    isEligible: true,
    netConsideration: netCons,
    longTermCapitalGain: ltcg,
    utilizedForMachinery: utilized,
    exemptCapitalGain,
    taxableCapitalGain,
    is100PercentExempt: taxableCapitalGain === 0,
    notes,
  };
}
