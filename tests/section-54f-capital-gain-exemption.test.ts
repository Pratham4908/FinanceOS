import { calculateSection54fExemption } from '../lib/section54fCapitalGainExemption';

describe('Feature 266: Section 54F Capital Gain Exemption Rules', () => {
  it('calculates proportionate exemption and respects ₹10 Cr Budget 2023 cap', () => {
    const res = calculateSection54fExemption({
      netSaleConsideration: 50000000, // ₹5 Crores
      longTermCapitalGain: 30000000, // ₹3 Crores
      costOfNewResidentialHouseOrCgasDeposit: 25000000, // ₹2.5 Crores (50%)
      numberOfExistingResidentialHousesOwnedOnDateOfTransfer: 1,
      buysAnotherHouseWithin1YearOrConstructsWithin3Years: false,
    });

    expect(res.isEligibleForSection54f).toBe(true);
    expect(res.proportionateExemptionFormulaPercent).toBe(50.0);
    expect(res.approvedSection54fExemption).toBe(15000000); // 50% of 3 Cr
    expect(res.netTaxableLongTermCapitalGain).toBe(15000000);
    expect(res.clawbackWarning).toBeNull();
  });

  it('rejects exemption if assessee owns more than 1 residential house on transfer date', () => {
    const res = calculateSection54fExemption({
      netSaleConsideration: 50000000,
      longTermCapitalGain: 30000000,
      costOfNewResidentialHouseOrCgasDeposit: 50000000,
      numberOfExistingResidentialHousesOwnedOnDateOfTransfer: 2, // 2 houses
      buysAnotherHouseWithin1YearOrConstructsWithin3Years: false,
    });

    expect(res.isEligibleForSection54f).toBe(false);
    expect(res.approvedSection54fExemption).toBe(0);
    expect(res.netTaxableLongTermCapitalGain).toBe(30000000);
  });
});

