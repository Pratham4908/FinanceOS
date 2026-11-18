import { calculatePomisToRdAutoSip } from '../lib/pomisToRdAutoSipRules';

describe('Feature 345: POMIS to 5-Year Recurring Deposit (RD) Auto-SIP Engine', () => {
  it('computes auto-sweep and wealth creation for maximum ₹9 Lakh single POMIS deposit', () => {
    // Principal: ₹9,00,000 at 7.4% -> Monthly SIP = ₹5,550
    // Total RD deposits over 60 months = 5550 * 60 = ₹333,000
    // RD maturity at 6.7% quarterly compounding will be > ₹395,000
    // Total composite corpus > ₹1,295,000
    const res = calculatePomisToRdAutoSip({
      pomisDepositAmount: 900000,
    });

    expect(res.pomisPrincipalProtected).toBe(900000);
    expect(res.monthlyInterestSipAmount).toBe(5550);
    expect(res.totalRdDepositsOver60Months).toBe(333000);
    expect(res.rdMaturityValueAt6_7Percent).toBeGreaterThan(395000);
    expect(res.totalCompositeCorpusAt5Years).toBeGreaterThan(1295000);
    expect(res.effectiveCompoundedAnnualYieldPercent).toBeGreaterThan(7.0);
  });

  it('computes auto-sweep for maximum ₹15 Lakh joint POMIS deposit', () => {
    // Principal: ₹15,00,000 at 7.4% -> Monthly SIP = ₹9,250
    // Total RD deposits = 9250 * 60 = ₹555,000
    // RD maturity > ₹660,000
    // Total 5-year corpus > ₹2,160,000
    const res = calculatePomisToRdAutoSip({
      pomisDepositAmount: 1500000,
    });

    expect(res.pomisPrincipalProtected).toBe(1500000);
    expect(res.monthlyInterestSipAmount).toBe(9250);
    expect(res.totalRdDepositsOver60Months).toBe(555000);
    expect(res.rdMaturityValueAt6_7Percent).toBeGreaterThan(660000);
    expect(res.totalCompositeCorpusAt5Years).toBeGreaterThan(2160000);
  });

  it('handles zero or fractional amounts safely', () => {
    const res = calculatePomisToRdAutoSip({
      pomisDepositAmount: 0,
    });

    expect(res.pomisPrincipalProtected).toBe(0);
    expect(res.monthlyInterestSipAmount).toBe(0);
    expect(res.totalCompositeCorpusAt5Years).toBe(0);
  });
});
