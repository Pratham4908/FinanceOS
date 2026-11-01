export type TenantType = 'INDIVIDUAL_SALARIED_NON_AUDIT' | 'BUSINESS_TAX_AUDIT_ENTITY';
export type RentalPropertyType = 'RESIDENTIAL_LAND_BUILDING' | 'PLANT_MACHINERY_EQUIPMENT';

export interface Section194iInput {
  monthlyRentInr: number; // e.g. ₹65,000
  tenantType: TenantType;
  propertyType?: RentalPropertyType;
  hasLandlordPanFurnished?: boolean;
}

export interface Section194iReport {
  monthlyRentInr: number;
  annualRentInr: number;
  isTdsMandatory: boolean;
  statutorySection: 'SECTION_194_IB' | 'SECTION_194_I' | 'EXEMPT_BELOW_THRESHOLD';
  statutoryTdsRatePct: number;
  monthlyTdsDeductibleInr: number;
  annualTdsDeductibleInr: number;
  netMonthlyRentPayableToLandlordInr: number;
  complianceChallanForm: string; // Form 26QC (PAN based) vs Form 26Q (TAN based)
  isTanRequired: boolean;
  complianceAdvisory: string;
}

export const SEC_194IB_MONTHLY_THRESHOLD_INR = 50000;
export const SEC_194I_ANNUAL_THRESHOLD_INR = 240000;
export const SEC_194IB_BUDGET_2024_RATE_PCT = 2.0; // Reduced from 5% to 2% effective Oct 1, 2024
export const SEC_194I_BUILDING_RATE_PCT = 10.0;
export const SEC_194I_MACHINERY_RATE_PCT = 2.0;
export const SEC_206AA_NO_PAN_RATE_PCT = 20.0;

/**
 * Validates Section 194-IB (Individual/HUF ₹50k+ rent TDS via Form 26QC)
 * and Section 194-I (Business/Audit cases > ₹2.4L/yr) withholding compliance.
 */
export function calculateSection194iRentTds(input: Section194iInput): Section194iReport {
  const monthly = Math.max(0, input.monthlyRentInr);
  const annual = monthly * 12;
  const isIndividual = input.tenantType === 'INDIVIDUAL_SALARIED_NON_AUDIT';
  const hasPan = input.hasLandlordPanFurnished ?? true;
  const propType = input.propertyType ?? 'RESIDENTIAL_LAND_BUILDING';

  if (isIndividual) {
    // Section 194-IB: Applicable if monthly rent > ₹50,000
    const isApplicable = monthly > SEC_194IB_MONTHLY_THRESHOLD_INR;

    if (!isApplicable) {
      return {
        monthlyRentInr: monthly,
        annualRentInr: annual,
        isTdsMandatory: false,
        statutorySection: 'EXEMPT_BELOW_THRESHOLD',
        statutoryTdsRatePct: 0,
        monthlyTdsDeductibleInr: 0,
        annualTdsDeductibleInr: 0,
        netMonthlyRentPayableToLandlordInr: monthly,
        complianceChallanForm: 'None (Below ₹50,000 monthly threshold)',
        isTanRequired: false,
        complianceAdvisory: `Monthly rent of ₹${monthly.toLocaleString('en-IN')} is within the ₹50,000/mo threshold. Zero TDS deduction required.`,
      };
    }

    const rate = hasPan ? SEC_194IB_BUDGET_2024_RATE_PCT : SEC_206AA_NO_PAN_RATE_PCT;
    const monthlyTds = Math.round(monthly * (rate / 100));
    // Without PAN, TDS cannot exceed rent for the last month
    const annualTds = monthlyTds * 12;

    return {
      monthlyRentInr: monthly,
      annualRentInr: annual,
      isTdsMandatory: true,
      statutorySection: 'SECTION_194_IB',
      statutoryTdsRatePct: rate,
      monthlyTdsDeductibleInr: monthlyTds,
      annualTdsDeductibleInr: annualTds,
      netMonthlyRentPayableToLandlordInr: monthly - monthlyTds,
      complianceChallanForm: 'Form 26QC (PAN-based challan-cum-statement)',
      isTanRequired: false,
      complianceAdvisory: `MANDATORY TDS: Deduct ${rate}% TDS (₹${monthlyTds.toLocaleString('en-IN')}/mo). Deduct once annually in March or last month of tenancy, file Form 26QC within 30 days. No TAN needed!`,
    };
  }

  // Section 194-I: Business/audit entity
  const is194IApplicable = annual > SEC_194I_ANNUAL_THRESHOLD_INR;
  if (!is194IApplicable) {
    return {
      monthlyRentInr: monthly,
      annualRentInr: annual,
      isTdsMandatory: false,
      statutorySection: 'EXEMPT_BELOW_THRESHOLD',
      statutoryTdsRatePct: 0,
      monthlyTdsDeductibleInr: 0,
      annualTdsDeductibleInr: 0,
      netMonthlyRentPayableToLandlordInr: monthly,
      complianceChallanForm: 'None (Below ₹2,40,000 annual threshold)',
      isTanRequired: false,
      complianceAdvisory: `Annual rent of ₹${annual.toLocaleString('en-IN')} is under ₹2,40,000 threshold. Zero TDS.`,
    };
  }

  const rate = hasPan
    ? (propType === 'PLANT_MACHINERY_EQUIPMENT' ? SEC_194I_MACHINERY_RATE_PCT : SEC_194I_BUILDING_RATE_PCT)
    : SEC_206AA_NO_PAN_RATE_PCT;

  const monthlyTds = Math.round(monthly * (rate / 100));
  const annualTds = monthlyTds * 12;

  return {
    monthlyRentInr: monthly,
    annualRentInr: annual,
    isTdsMandatory: true,
    statutorySection: 'SECTION_194_I',
    statutoryTdsRatePct: rate,
    monthlyTdsDeductibleInr: monthlyTds,
    annualTdsDeductibleInr: annualTds,
    netMonthlyRentPayableToLandlordInr: monthly - monthlyTds,
    complianceChallanForm: 'Form 26Q Quarterly Return (Requires TAN & Challan ITNS 281)',
    isTanRequired: true,
    complianceAdvisory: `BUSINESS TDS: Deduct ${rate}% TDS (₹${monthlyTds.toLocaleString('en-IN')}/mo) under Section 194-I. Requires TAN, Challan 281 deposit by 7th of next month, and quarterly Form 26Q filing.`,
  };
}
