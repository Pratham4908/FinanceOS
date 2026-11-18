import {
  calculateSection194sCryptoTds,
  SPECIFIED_PERSON_CRYPTO_THRESHOLD,
  NON_SPECIFIED_PERSON_CRYPTO_THRESHOLD,
} from '../lib/section194sCryptoTdsRules';

describe('Feature 330: Section 194-S Crypto / VDA 1% TDS Engine', () => {
  it('deducts 1% TDS on crypto transfer exceeding ₹50,000 threshold for Specified Person', () => {
    const res = calculateSection194sCryptoTds({
      isBuyerSpecifiedPerson: true,
      currentCryptoTransferValue: 80000,
      priorCryptoTransfersInFy: 0,
      isCryptoToCryptoOrInKind: false,
      hasSellerValidPan: true,
      sellerAcquisitionCost: 50000,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRatePercent).toBe(1);
    expect(res.tdsAmount).toBe(800); // 1% of 80,000
    expect(res.netPayoutToSeller).toBe(79200);
    expect(res.applicableThreshold).toBe(SPECIFIED_PERSON_CRYPTO_THRESHOLD); // 50,000
    // Gain: 30,000 * 31.2% = 9360
    expect(res.section115bbhEstimated30PercentTax).toBe(9360);
  });

  it('exempts Specified Person transfer below ₹50,000 threshold', () => {
    const res = calculateSection194sCryptoTds({
      isBuyerSpecifiedPerson: true,
      currentCryptoTransferValue: 35000,
      priorCryptoTransfersInFy: 0,
      isCryptoToCryptoOrInKind: false,
      hasSellerValidPan: true,
      sellerAcquisitionCost: 20000,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.tdsAmount).toBe(0);
    expect(res.netPayoutToSeller).toBe(35000);
  });

  it('triggers TDS at ₹10,000 threshold for corporate / non-specified buyers', () => {
    const res = calculateSection194sCryptoTds({
      isBuyerSpecifiedPerson: false,
      currentCryptoTransferValue: 25000,
      priorCryptoTransfersInFy: 0,
      isCryptoToCryptoOrInKind: false,
      hasSellerValidPan: true,
      sellerAcquisitionCost: 15000,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.applicableThreshold).toBe(NON_SPECIFIED_PERSON_CRYPTO_THRESHOLD); // 10,000
    expect(res.tdsAmount).toBe(250); // 1% of 25,000
  });

  it('penalizes missing seller PAN with 20% TDS under Section 206AA', () => {
    const res = calculateSection194sCryptoTds({
      isBuyerSpecifiedPerson: true,
      currentCryptoTransferValue: 100000,
      priorCryptoTransfersInFy: 0,
      isCryptoToCryptoOrInKind: false,
      hasSellerValidPan: false,
      sellerAcquisitionCost: 60000,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRatePercent).toBe(20);
    expect(res.tdsAmount).toBe(20000);
    expect(res.netPayoutToSeller).toBe(80000);
  });

  it('flags dual-leg TDS requirement on crypto-to-crypto token swaps', () => {
    const res = calculateSection194sCryptoTds({
      isBuyerSpecifiedPerson: true,
      currentCryptoTransferValue: 150000,
      priorCryptoTransfersInFy: 0,
      isCryptoToCryptoOrInKind: true,
      hasSellerValidPan: true,
      sellerAcquisitionCost: 100000,
    });

    expect(res.isDualLegTdsRequired).toBe(true);
    expect(res.notes.some((n) => n.includes('Crypto-to-Crypto Trade'))).toBe(true);
  });
});
