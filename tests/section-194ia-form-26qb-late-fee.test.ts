import { calculateSection194iaLateFee } from '../lib/section194iaForm26qbLateFee';

describe('Feature 250: Section 194-IA Form 26QB 30-Day Window & Sec 234E Late Fee', () => {
  it('should calculate ₹200/day late fee and 1.5%/month interest on delayed Form 26QB', () => {
    // Payment made May 10, 2024 -> End of May is May 31 -> Due date is June 30, 2024
    // Filed July 20, 2024 -> 20 days delay
    const res = calculateSection194iaLateFee({
      propertyDealConsideration: 8000000,
      dateOfPaymentOrCreditIso: '2024-05-10',
      actualDateOfForm26qbFilingIso: '2024-07-20',
      tdsAmountDeducted: 80000,
    });

    expect(res.isDelayed).toBe(true);
    expect(res.daysOfDelay).toBe(20);
    expect(res.approvedLateFeeAmount).toBe(20 * 200); // ₹4,000
    expect(res.section201_1aInterest1_5PctPerMonth).toBe(Math.round(80000 * 0.015 * 1)); // 1 month = 1,200
    expect(res.totalPenalPayableToIncomeTax).toBe(5200);
  });

  it('should enforce statutory ceiling under Section 234E(2) that fee cannot exceed TDS amount', () => {
    // Huge delay of 500 days: 500 * 200 = 1,00,000, but TDS is only 50,000
    const res = calculateSection194iaLateFee({
      propertyDealConsideration: 5000000,
      dateOfPaymentOrCreditIso: '2022-01-10',
      actualDateOfForm26qbFilingIso: '2024-05-20',
      tdsAmountDeducted: 50000,
    });

    expect(res.isDelayed).toBe(true);
    expect(res.grossCalculatedDailyLateFee).toBeGreaterThan(50000);
    expect(res.approvedLateFeeAmount).toBe(50000); // Capped to TDS amount!
    expect(res.isSection271hPenaltyRiskActive).toBe(true); // Delay > 365 days
  });
});

