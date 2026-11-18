/**
 * Feature 332: Section 54G & Section 54GA Urban to Rural / SEZ Industrial Undertaking Shift Exemption
 *
 * Statutory References:
 * - Section 54G of the Income-tax Act, 1961 (Shifting from urban area to non-urban/rural area).
 * - Section 54GA of the Income-tax Act, 1961 (Shifting from urban area to any Special Economic Zone - SEZ).
 *
 * Key Statutory Rules:
 * 1. Scope: Capital gains arising from transfer of capital assets (machinery, plant, building, or land)
 *    used for the purpose of an industrial undertaking situated in an urban area.
 * 2. Statutory Trigger: The transfer must be in the course of or in consequence of shifting the
 *    industrial undertaking to a non-urban area (54G) or to any SEZ (54GA).
 * 3. 1-Year Prior / 3-Year Post Window: Assessee must, within 1 year before or 3 years after the transfer:
 *    - Purchase new machinery or plant.
 *    - Acquire land/building or construct building in the new area/SEZ.
 *    - Incur shifting expenses (relocation of plant, machinery, and workers).
 * 4. Exemption Quantum:
 *    - If Reinvestment >= Capital Gain => 100% exempt.
 *    - If Reinvestment < Capital Gain => Exemption equal to reinvested + shifting cost.
 * 5. CGAS 1988: Unutilized gains may be deposited in Capital Gains Account Scheme before 139(1) due date.
 * 6. Lock-in: 3 years from acquisition of new assets.
 */

export type ShiftingDestination = 'NON_URBAN_RURAL_AREA_54G' | 'SPECIAL_ECONOMIC_ZONE_54GA';

export interface Section54gInput {
  shiftingDestination: ShiftingDestination;
  isShiftingFromDesignatedUrbanArea: boolean;
  totalCapitalGainsFromUrbanTransfer: number;
  newMachineryPlantCost: number;
  newLandBuildingCostOrConstruction: number;
  actualShiftingAndRelocationExpenses: number;
  cgasDepositBeforeItrDueDate: number;
}

export interface Section54gResult {
  isEligible: boolean;
  governingSection: '54G' | '54GA' | 'NONE';
  disqualificationReason?: string;
  totalCapitalGain: number;
  totalEligibleReinvestment: number;
  exemptCapitalGain: number;
  taxableCapitalGain: number;
  is100PercentExempt: boolean;
  notes: string[];
}

export function calculateSection54gOr54gaExemption(input: Section54gInput): Section54gResult {
  const notes: string[] = [];
  const gains = Math.max(0, input.totalCapitalGainsFromUrbanTransfer);

  // Rule 1: Must be shifting from designated urban area
  if (!input.isShiftingFromDesignatedUrbanArea) {
    return {
      isEligible: false,
      governingSection: 'NONE',
      disqualificationReason:
        'Sections 54G and 54GA require the original industrial undertaking to be situated in a designated urban area declared by the Central Government.',
      totalCapitalGain: gains,
      totalEligibleReinvestment: 0,
      exemptCapitalGain: 0,
      taxableCapitalGain: gains,
      is100PercentExempt: false,
      notes: ['Not an urban industrial shift.'],
    };
  }

  const governingSection =
    input.shiftingDestination === 'NON_URBAN_RURAL_AREA_54G' ? '54G' : '54GA';

  // Rule 2: Compute aggregate eligible expenditure
  const totalEligibleReinvestment =
    Math.max(0, input.newMachineryPlantCost) +
    Math.max(0, input.newLandBuildingCostOrConstruction) +
    Math.max(0, input.actualShiftingAndRelocationExpenses) +
    Math.max(0, input.cgasDepositBeforeItrDueDate);

  let exemptCapitalGain = 0;
  if (totalEligibleReinvestment >= gains) {
    exemptCapitalGain = gains;
    notes.push(
      `100% Capital Gain exempt under Section ${governingSection}: Reinvestment & shifting expenses exceed total gain.`,
    );
  } else {
    exemptCapitalGain = totalEligibleReinvestment;
    notes.push(
      `Partial exemption under Section ${governingSection}: ₹${totalEligibleReinvestment.toLocaleString('en-IN')} sheltered out of ₹${gains.toLocaleString('en-IN')}.`,
    );
  }

  const taxableCapitalGain = gains - exemptCapitalGain;
  notes.push('Statutory Lock-in: New machinery, land, and building locked for 3 years.');
  notes.push('Includes actual relocation and worker shifting expenses as eligible reinvestment.');

  return {
    isEligible: true,
    governingSection,
    totalCapitalGain: gains,
    totalEligibleReinvestment,
    exemptCapitalGain,
    taxableCapitalGain,
    is100PercentExempt: taxableCapitalGain === 0,
    notes,
  };
}
