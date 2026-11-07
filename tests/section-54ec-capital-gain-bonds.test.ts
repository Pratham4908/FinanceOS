import { calculateSection54ecExemption } from '../lib/section54ecCapitalGainBonds';

describe('Feature 226: Section 54EC Capital Gain Bonds', () => {
  it('should exempt LTCG within ₹50 Lakh cap if invested within 6 months', () => {
    const res = calculateSection54ecExemption({
      longTermCapitalGainFromLandOrBuilding: 4500000,
      dateOfAssetTransferIso: '2024-04-10',
      dateOfBondInvestmentIso: '2024-08-15',
      bondInvestmentAmount: 4500000,
      isLoanOrAdvanceTakenAgainstBonds: false,
      yearsHeldSinceBondInvestment: 1,
    });

    expect(res.isEligibleForExemption).toBe(true);
    expect(res.isWithinSixMonthsWindow).toBe(true);
    expect(res.exemptCapitalGainAmount).toBe(4500000);
    expect(res.remainingTaxableLtcg).toBe(0);
    expect(res.taxSavedEstimateAt12_5Pct).toBe(Math.round(4500000 * 0.125));
  });

  it('should enforce statutory ₹50 Lakh ceiling across current and next FY', () => {
    const res = calculateSection54ecExemption({
      longTermCapitalGainFromLandOrBuilding: 8000000,
      dateOfAssetTransferIso: '2024-05-01',
      dateOfBondInvestmentIso: '2024-07-01',
      bondInvestmentAmount: 7000000,
      prior54ecInvestmentsInSameOrNextFy: 2000000,
      isLoanOrAdvanceTakenAgainstBonds: false,
      yearsHeldSinceBondInvestment: 0,
    });

    expect(res.isEligibleForExemption).toBe(true);
    expect(res.exemptCapitalGainAmount).toBe(3000000); // 50L cap - 20L prior = 30L remaining
    expect(res.remainingTaxableLtcg).toBe(5000000);
  });

  it('should reject exemption if investment date exceeds 6 months', () => {
    const res = calculateSection54ecExemption({
      longTermCapitalGainFromLandOrBuilding: 4000000,
      dateOfAssetTransferIso: '2024-01-01',
      dateOfBondInvestmentIso: '2024-08-15', // > 6 months
      bondInvestmentAmount: 4000000,
      isLoanOrAdvanceTakenAgainstBonds: false,
      yearsHeldSinceBondInvestment: 0,
    });

    expect(res.isEligibleForExemption).toBe(false);
    expect(res.isWithinSixMonthsWindow).toBe(false);
    expect(res.exemptCapitalGainAmount).toBe(0);
  });

  it('should trigger clawback if loan or advance taken against bonds before 5 years', () => {
    const res = calculateSection54ecExemption({
      longTermCapitalGainFromLandOrBuilding: 5000000,
      dateOfAssetTransferIso: '2024-04-10',
      dateOfBondInvestmentIso: '2024-06-10',
      bondInvestmentAmount: 5000000,
      isLoanOrAdvanceTakenAgainstBonds: true, // Violation!
      yearsHeldSinceBondInvestment: 2,
    });

    expect(res.isViolationTriggered).toBe(true);
    expect(res.revokedExemptionDeemedLtcgIncome).toBe(5000000);
    expect(res.isEligibleForExemption).toBe(false);
  });
});

