import { resolveMultiTierWithholding } from '../lib/multiTierWithholdingResolutionRules';

describe('Feature 337: Section 194R vs 194J vs 194C Withholding Resolution Engine', () => {
  it('classifies composite event management contract under Section 194C (not 194R)', () => {
    const res = resolveMultiTierWithholding({
      context: 'EVENT_MANAGEMENT_COMPOSITE_CONTRACT',
      grossAmount: 5000000,
      payeeType: 'COMPANY_OR_FIRM',
      hasValidPan: true,
    });

    expect(res.governingSection).toBe('194C');
    expect(res.statutoryTdsRatePercent).toBe(2);
    expect(res.tdsAmount).toBe(100000); // 2% of 50 Lakhs
    expect(res.reportingCodeForm26Q).toBe('94C');
  });

  it('classifies dealer leisure travel incentive under Section 194R (10%)', () => {
    const res = resolveMultiTierWithholding({
      context: 'DEALER_INCENTIVE_LEISURE_TRIP',
      grossAmount: 150000,
      payeeType: 'INDIVIDUAL_OR_HUF',
      hasValidPan: true,
    });

    expect(res.governingSection).toBe('194R');
    expect(res.statutoryTdsRatePercent).toBe(10);
    expect(res.tdsAmount).toBe(15000); // 10% of 1.5 Lakhs
  });

  it('treats travel bill in consultant name as Section 194J professional fees', () => {
    const res = resolveMultiTierWithholding({
      context: 'CONSULTANT_TRAVEL_REIMBURSEMENT_CONSULTANT_NAME',
      grossAmount: 80000,
      payeeType: 'INDIVIDUAL_OR_HUF',
      hasValidPan: true,
    });

    expect(res.governingSection).toBe('194J');
    expect(res.statutoryTdsRatePercent).toBe(10);
    expect(res.tdsAmount).toBe(8000);
  });

  it('exempts pure agent reimbursements where invoice is in client name', () => {
    const res = resolveMultiTierWithholding({
      context: 'CONSULTANT_PURE_AGENT_CLIENT_NAME',
      grossAmount: 45000,
      payeeType: 'INDIVIDUAL_OR_HUF',
      hasValidPan: true,
    });

    expect(res.governingSection).toBe('EXEMPT_PURE_AGENT');
    expect(res.statutoryTdsRatePercent).toBe(0);
    expect(res.tdsAmount).toBe(0);
    expect(res.netPayout).toBe(45000);
  });

  it('classifies retained luxury samples given to celebrity as Section 194R', () => {
    const res = resolveMultiTierWithholding({
      context: 'CELEBRITY_LUXURY_GIFT_RETAINED',
      grossAmount: 300000,
      payeeType: 'INDIVIDUAL_OR_HUF',
      hasValidPan: true,
    });

    expect(res.governingSection).toBe('194R');
    expect(res.statutoryTdsRatePercent).toBe(10);
    expect(res.tdsAmount).toBe(30000);
  });
});
