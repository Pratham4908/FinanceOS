import { calculatePomisToRdCompounding } from '../lib/pomisToRdCompoundingEngine';

describe('Feature 232: POMIS to RD Automatic SIP Compounding Engine', () => {
  it('should compound ₹9 Lakhs single POMIS monthly payout into RD for 5 years', () => {
    const res = calculatePomisToRdCompounding({
      pomisPrincipalDeposit: 900000,
      pomisAnnualInterestRatePercent: 7.4,
      rdAnnualInterestRatePercent: 6.7,
      tenureYears: 5,
    });

    expect(res.monthlyPomisPayout).toBe(5550); // 9,00,000 * 7.4% / 12 = 5,550
    expect(res.totalPomisInterestGenerated5Yrs).toBe(5550 * 60); // 3,33,000
    expect(res.rdMaturityCorpusAccumulated).toBeGreaterThan(333000);
    expect(res.rdInterestBonusGenerated).toBeGreaterThan(50000); // Substantial interest on interest
    expect(res.effectiveCompoundedAnnualReturnPercent).toBeGreaterThan(7.4);
    expect(res.finalTotalCorpusAt5Yrs).toBe(900000 + res.rdMaturityCorpusAccumulated);
  });

  it('should compound ₹15 Lakhs joint POMIS monthly payout', () => {
    const res = calculatePomisToRdCompounding({
      pomisPrincipalDeposit: 1500000,
      pomisAnnualInterestRatePercent: 7.4,
      rdAnnualInterestRatePercent: 6.7,
      tenureYears: 5,
    });

    expect(res.monthlyPomisPayout).toBe(9250); // 15,00,000 * 7.4% / 12 = 9,250
    expect(res.totalPomisInterestGenerated5Yrs).toBe(9250 * 60); // 5,55,000
    expect(res.rdInterestBonusGenerated).toBeGreaterThan(90000);
  });
});

