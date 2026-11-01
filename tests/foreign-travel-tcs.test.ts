import { calculateForeignTravelTcs } from '../lib/foreignTravelTcs';

describe('Foreign Travel TCS Section 206C(1G) Engine', () => {
  it('splits overseas tour package into 5% (up to ₹7L) and 20% (above ₹7L)', () => {
    const report = calculateForeignTravelTcs({
      remittanceAmountInr: 1000000, // ₹10 Lakhs
      remittancePurpose: 'OVERSEAS_TOUR_PACKAGE',
      priorRemittancesInCurrentFyInr: 0,
      hasPanFurnished: true,
    });

    expect(report.lowerTierAmountInr).toBe(700000);
    expect(report.higherTierAmountInr).toBe(300000);
    // 5% of 7L = 35,000; 20% of 3L = 60,000. Total = 95,000
    expect(report.totalTcsPayableInr).toBe(95000);
    expect(report.totalCashOutflowInr).toBe(1095000);
  });

  it('exempts first ₹7 Lakhs for education self-funded remittances', () => {
    const report = calculateForeignTravelTcs({
      remittanceAmountInr: 600000,
      remittancePurpose: 'EDUCATION_SELF_OR_MEDICAL',
      hasPanFurnished: true,
    });

    expect(report.totalTcsPayableInr).toBe(0);
  });
});
