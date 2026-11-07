import { calculateSection194ibRentTds } from '../lib/section194ibRentTds';

describe('Feature 227: Section 194-IB Monthly Rent TDS', () => {
  it('should deduct 2% TDS on annual rent when monthly rent exceeds ₹50,000', () => {
    const res = calculateSection194ibRentTds({
      monthlyRentAmount: 60000,
      monthsOccupiedInFy: 12,
      landlordHasPan: true,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.statutoryTdsRatePercent).toBe(2.0);
    expect(res.totalAnnualRentPaid).toBe(720000);
    expect(res.finalTdsDeductibleAmount).toBe(14400); // 2% of 7,20,000
    expect(res.netPayableToLandlordInLastMonth).toBe(60000 - 14400);
  });

  it('should exempt rent <= ₹50,000/month', () => {
    const res = calculateSection194ibRentTds({
      monthlyRentAmount: 50000,
      monthsOccupiedInFy: 12,
      landlordHasPan: true,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.finalTdsDeductibleAmount).toBe(0);
  });

  it('should enforce Section 194-IB(4) statutory ceiling when landlord has no PAN', () => {
    const res = calculateSection194ibRentTds({
      monthlyRentAmount: 70000,
      monthsOccupiedInFy: 12,
      landlordHasPan: false, // 20% TDS = 1,68,000, but last month rent is only 70,000!
    });

    expect(res.statutoryTdsRatePercent).toBe(20.0);
    expect(res.grossCalculatedTds).toBe(168000);
    expect(res.isSection194ib4CapApplied).toBe(true);
    expect(res.finalTdsDeductibleAmount).toBe(70000); // Capped to 1 month rent
    expect(res.netPayableToLandlordInLastMonth).toBe(0);
  });
});

