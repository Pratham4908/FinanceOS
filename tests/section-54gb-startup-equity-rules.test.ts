import { calculateSection54gbExemption } from '../lib/section54gbStartupEquityRules';

describe('Feature 338: Section 54GB Capital Gains Exemption for Start-Up Equity', () => {
  it('approves 100% exemption when machinery investment equals or exceeds net consideration', () => {
    const res = calculateSection54gbExemption({
      isResidentialPropertyTransfer: true,
      netSaleConsideration: 10000000, // ₹1 Crore
      longTermCapitalGain: 6000000, // ₹60 Lakhs
      equitySharesSubscriptionAmount: 10000000,
      shareholdingPercentageAfterSubscription: 35, // > 25%
      isStartUpEligibleUnder80Iac: true,
      utilizedForNewMachineryWithin1Year: 10000000, // 100% utilized
    });

    expect(res.isEligible).toBe(true);
    expect(res.exemptCapitalGain).toBe(6000000);
    expect(res.taxableCapitalGain).toBe(0);
    expect(res.is100PercentExempt).toBe(true);
  });

  it('calculates proportional exemption when machinery utilization is less than net consideration', () => {
    // Net consideration: ₹1 Crore, LTCG: ₹50 Lakhs, Machinery: ₹60 Lakhs (60%)
    // Exemption: ₹50 Lakhs * 60% = ₹30 Lakhs
    const res = calculateSection54gbExemption({
      isResidentialPropertyTransfer: true,
      netSaleConsideration: 10000000,
      longTermCapitalGain: 5000000,
      equitySharesSubscriptionAmount: 6000000,
      shareholdingPercentageAfterSubscription: 30,
      isStartUpEligibleUnder80Iac: true,
      utilizedForNewMachineryWithin1Year: 6000000,
    });

    expect(res.isEligible).toBe(true);
    expect(res.exemptCapitalGain).toBe(3000000);
    expect(res.taxableCapitalGain).toBe(2000000);
  });

  it('rejects claim if taxpayer holds 25% or less voting rights', () => {
    const res = calculateSection54gbExemption({
      isResidentialPropertyTransfer: true,
      netSaleConsideration: 5000000,
      longTermCapitalGain: 3000000,
      equitySharesSubscriptionAmount: 5000000,
      shareholdingPercentageAfterSubscription: 25, // Must be > 25%
      isStartUpEligibleUnder80Iac: true,
      utilizedForNewMachineryWithin1Year: 5000000,
    });

    expect(res.isEligible).toBe(false);
    expect(res.disqualificationReason).toContain('mandates holding more than 25% share capital');
  });

  it('rejects commercial property transfers under Section 54GB', () => {
    const res = calculateSection54gbExemption({
      isResidentialPropertyTransfer: false, // Commercial
      netSaleConsideration: 8000000,
      longTermCapitalGain: 4000000,
      equitySharesSubscriptionAmount: 8000000,
      shareholdingPercentageAfterSubscription: 40,
      isStartUpEligibleUnder80Iac: true,
      utilizedForNewMachineryWithin1Year: 8000000,
    });

    expect(res.isEligible).toBe(false);
    expect(res.disqualificationReason).toContain('exclusively to transfer of a residential property');
  });
});
