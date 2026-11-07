import { calculateSection194oEcommerceTds } from '../lib/section194oEcommerceTds';

describe('Feature 254: Section 194-O E-Commerce 0.1% TDS Sentinel', () => {
  it('should deduct slashed 0.1% TDS for sales exceeding ₹5 Lakhs post Budget 2024', () => {
    const res = calculateSection194oEcommerceTds({
      grossGrossSalesAmountFacilitated: 1200000,
      isParticipantIndividualOrHuf: true,
      participantHasValidPanOrAadhaar: true,
      isTransactionPostOctober2024: true,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.isSmallIndividualSellerExempt).toBe(false);
    expect(res.tdsRatePercent).toBe(0.1);
    expect(res.tdsAmountWithheldByPlatform).toBe(1200); // 0.1% of 12,00,000 = 1,200
    expect(res.netPayoutToSeller).toBe(1200000 - 1200);
  });

  it('should exempt individual/HUF seller when annual sales are <= ₹5 Lakhs', () => {
    const res = calculateSection194oEcommerceTds({
      grossGrossSalesAmountFacilitated: 420000,
      isParticipantIndividualOrHuf: true,
      participantHasValidPanOrAadhaar: true,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.isSmallIndividualSellerExempt).toBe(true);
    expect(res.tdsAmountWithheldByPlatform).toBe(0);
  });

  it('should apply 5% penal rate under Section 206AA if PAN/Aadhaar is missing', () => {
    const res = calculateSection194oEcommerceTds({
      grossGrossSalesAmountFacilitated: 800000,
      isParticipantIndividualOrHuf: true,
      participantHasValidPanOrAadhaar: false,
    });

    expect(res.tdsRatePercent).toBe(5.0);
    expect(res.tdsAmountWithheldByPlatform).toBe(40000); // 5% of 8,00,000
  });
});

