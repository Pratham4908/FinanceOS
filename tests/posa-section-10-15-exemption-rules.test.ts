import { calculatePosaExemptionAndShelter } from '../lib/posaSection10_15ExemptionRules';

describe('Feature 324: Post Office Savings Account (POSA) Section 10(15)(i) Exemption Engine', () => {
  it('exempts up to ₹3,500 under Section 10(15)(i) on individual account and funnels remainder into 80TTA', () => {
    // POSA interest: ₹5,000, Bank savings: ₹6,000, Non-senior
    // Step 1: 10(15)(i) exempts ₹3,500 -> residual POSA = ₹1,500
    // Step 2: Total for 80TTA = ₹1,500 + ₹6,000 = ₹7,500 (fully within ₹10k limit)
    // Total tax-free interest: ₹3,500 + ₹7,500 = ₹11,000
    const res = calculatePosaExemptionAndShelter({
      accountType: 'INDIVIDUAL',
      totalPosaInterestEarned: 5000,
      bankSavingsInterestEarned: 6000,
      taxpayerAge: 35,
      isResident: true,
      marginalTaxRate: 0.3,
    });

    expect(res.section10_15_Limit).toBe(3500);
    expect(res.section10_15_ExemptAmount).toBe(3500);
    expect(res.residualPosaInterest).toBe(1500);
    expect(res.totalSavingsInterestFor80T).toBe(7500);
    expect(res.section80Applied).toBe('80TTA');
    expect(res.section80DeductionAmount).toBe(7500);
    expect(res.totalTaxFreeInterest).toBe(11000);
    expect(res.taxableInterestRemaining).toBe(0);
  });

  it('exempts up to ₹7,000 on joint account under Section 10(15)(i)', () => {
    const res = calculatePosaExemptionAndShelter({
      accountType: 'JOINT',
      totalPosaInterestEarned: 9000,
      bankSavingsInterestEarned: 15000,
      taxpayerAge: 40,
      isResident: true,
      marginalTaxRate: 0.3,
    });

    expect(res.section10_15_Limit).toBe(7000);
    expect(res.section10_15_ExemptAmount).toBe(7000);
    expect(res.residualPosaInterest).toBe(2000);
    expect(res.totalSavingsInterestFor80T).toBe(17000);
    expect(res.section80DeductionAmount).toBe(10000); // 80TTA capped at 10k
    expect(res.taxableInterestRemaining).toBe(7000);
    expect(res.totalTaxFreeInterest).toBe(17000); // 7000 + 10000
  });

  it('synergizes with Section 80TTB ₹50,000 limit for resident senior citizens', () => {
    // POSA: ₹10,000 (joint), Bank savings: ₹45,000, Senior 65
    // 10(15)(i): ₹7,000 exempt -> residual POSA = ₹3,000
    // Total for 80TTB = ₹3,000 + ₹45,000 = ₹48,000 (fully within ₹50k limit)
    // Total tax-free: ₹7,000 + ₹48,000 = ₹55,000
    const res = calculatePosaExemptionAndShelter({
      accountType: 'JOINT',
      totalPosaInterestEarned: 10000,
      bankSavingsInterestEarned: 45000,
      taxpayerAge: 65,
      isResident: true,
      marginalTaxRate: 0.3,
    });

    expect(res.section80Applied).toBe('80TTB');
    expect(res.section80DeductionLimit).toBe(50000);
    expect(res.section80DeductionAmount).toBe(48000);
    expect(res.totalTaxFreeInterest).toBe(55000);
    expect(res.taxableInterestRemaining).toBe(0);
  });
});
