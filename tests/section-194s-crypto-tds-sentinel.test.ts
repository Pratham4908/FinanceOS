import { calculateSection194sCryptoTds } from '../lib/section194sCryptoTdsSentinel';

describe('Feature 259: Section 194S Crypto TDS Sentinel', () => {
  it('triggers 1% TDS on P2P transaction above ₹50,000 specified person limit with Form 26QE', () => {
    const res = calculateSection194sCryptoTds({
      transactionConsiderationAmount: 80000,
      aggregateConsiderationInFySoFar: 0,
      isBuyerSpecifiedPerson: true,
      isExchangeFacilitatedTransaction: false,
      sellerHasValidPan: true,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.statutoryThreshold).toBe(50000);
    expect(res.tdsRatePercent).toBe(1.0);
    expect(res.tdsAmountToDeduct).toBe(800);
    expect(res.netPayoutToSeller).toBe(79200);
    expect(res.complianceFilingForm).toBe('BUYER_P2P_FORM_26QE');
  });

  it('triggers 20% higher TDS when seller PAN is missing under Section 206AA', () => {
    const res = calculateSection194sCryptoTds({
      transactionConsiderationAmount: 100000,
      aggregateConsiderationInFySoFar: 0,
      isBuyerSpecifiedPerson: true,
      isExchangeFacilitatedTransaction: true,
      sellerHasValidPan: false,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRatePercent).toBe(20.0);
    expect(res.tdsAmountToDeduct).toBe(20000);
    expect(res.complianceFilingForm).toBe('EXCHANGE_CONSOLIDATED_26Q');
  });
});

