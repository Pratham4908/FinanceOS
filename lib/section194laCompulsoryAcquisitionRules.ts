/**
 * Feature 317: Section 194-LA Compulsory Real Estate Acquisition TDS & Compensation Matrix
 *
 * Statutory References:
 * - Section 194-LA of the Income-tax Act, 1961.
 * - Section 96 of the Right to Fair Compensation and Transparency in Land Acquisition,
 *   Rehabilitation and Resettlement Act, 2013 (RFCTLARR Act).
 * - CBDT Circular No. 36/2016 dated 25.10.2016.
 *
 * Key Statutory Rules:
 * 1. Scope: Any person responsible for paying to a resident any sum in the nature of
 *    compensation or enhanced compensation on account of compulsory acquisition of
 *    immovable property (other than agricultural land).
 * 2. Threshold: TDS applies only if the aggregate compensation in a financial year
 *    exceeds ₹2,50,000.
 * 3. TDS Rate: 10% under Section 194-LA (20% if recipient lacks valid PAN under Section 206AA).
 * 4. RFCTLARR Section 96 Immunity: Compensation awarded under the RFCTLARR Act, 2013 is
 *    COMPLETELY EXEMPT from income tax and exempt from TDS under Circular 36/2016.
 * 5. Agricultural Land Exclusion: Immovable property under 194-LA does not include
 *    agricultural land (whether rural or urban when acquired under specific land statutes).
 */

export type PropertyType = 'RESIDENTIAL_OR_COMMERCIAL' | 'INDUSTRIAL' | 'AGRICULTURAL_LAND';

export interface Section194laInput {
  propertyType: PropertyType;
  isAcquiredUnderRfctlarrAct2013: boolean; // RFCTLARR Act Sec 96 exemption
  compensationAmount: number;
  hasValidPan: boolean;
  isResident: boolean;
}

export interface Section194laResult {
  isTdsApplicable: boolean;
  exemptionGround?: string;
  grossCompensation: number;
  tdsRatePercent: number;
  tdsAmount: number;
  netPayoutToOwner: number;
  notes: string[];
}

export function calculateSection194laTds(input: Section194laInput): Section194laResult {
  const notes: string[] = [];
  const gross = Math.max(0, input.compensationAmount);

  // Rule 1: Agricultural land is explicitly outside Section 194-LA definition
  if (input.propertyType === 'AGRICULTURAL_LAND') {
    return {
      isTdsApplicable: false,
      exemptionGround:
        'Agricultural land is explicitly excluded from the definition of immovable property under Section 194-LA.',
      grossCompensation: gross,
      tdsRatePercent: 0,
      tdsAmount: 0,
      netPayoutToOwner: gross,
      notes: [
        'No TDS under Section 194-LA: Agricultural land is exempt from compulsory acquisition TDS.',
      ],
    };
  }

  // Rule 2: Section 96 of RFCTLARR Act 2013 immunity (CBDT Circular 36/2016)
  if (input.isAcquiredUnderRfctlarrAct2013) {
    return {
      isTdsApplicable: false,
      exemptionGround:
        'Exempt under Section 96 of RFCTLARR Act, 2013 read with CBDT Circular No. 36/2016. Compensation is immune from income tax and TDS.',
      grossCompensation: gross,
      tdsRatePercent: 0,
      tdsAmount: 0,
      netPayoutToOwner: gross,
      notes: [
        'RFCTLARR Act Section 96: Statutory immunity from all income tax and TDS deductions.',
      ],
    };
  }

  // Rule 3: Monetary threshold of ₹2,50,000
  const THRESHOLD = 250000;
  if (gross <= THRESHOLD) {
    return {
      isTdsApplicable: false,
      exemptionGround: `Compensation does not exceed statutory threshold of ₹${THRESHOLD.toLocaleString('en-IN')} in financial year.`,
      grossCompensation: gross,
      tdsRatePercent: 0,
      tdsAmount: 0,
      netPayoutToOwner: gross,
      notes: [
        `Under-threshold exemption: ₹${gross.toLocaleString('en-IN')} <= ₹${THRESHOLD.toLocaleString('en-IN')}.`,
      ],
    };
  }

  // Rule 4: TDS calculation (10% normal, 20% penal without PAN)
  const rate = input.hasValidPan ? 10 : 20;
  const tdsAmount = Math.round((gross * rate) / 100);
  const netPayoutToOwner = gross - tdsAmount;

  notes.push(
    input.hasValidPan
      ? 'Standard 10% TDS applied under Section 194-LA.'
      : 'Penal 20% TDS applied under Section 206AA due to missing/invalid PAN.',
  );
  notes.push(`TDS Certificate: Form 16A required to be issued to property owner.`);

  return {
    isTdsApplicable: true,
    grossCompensation: gross,
    tdsRatePercent: rate,
    tdsAmount,
    netPayoutToOwner,
    notes,
  };
}
