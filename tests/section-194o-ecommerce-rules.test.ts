import {
  calculateSection194oTds,
  INDIVIDUAL_HUF_194O_THRESHOLD,
} from '../lib/section194oEcommerceRules';

describe('Feature 327: Section 194-O E-Commerce Operator TDS Engine', () => {
  it('deducts slashed 0.1% TDS on post-Oct 2024 sales exceeding ₹5 Lakhs for Individual seller', () => {
    // Individual seller, total sales 8 Lakhs, post Oct 1 2024
    // 0.1% of ₹3 Lakhs current tx (prior ₹5 Lakhs) = ₹300
    const res = calculateSection194oTds({
      participantType: 'INDIVIDUAL_OR_HUF',
      grossSalesFacilitated: 300000,
      priorSalesInSameFy: 500000,
      hasValidPanOrAadhaar: true,
      transactionDateIsOnOrAfterOct1_2024: true,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRatePercent).toBe(0.1);
    expect(res.tdsAmount).toBe(300);
    expect(res.netPayoutToSeller).toBe(299700);
  });

  it('deducts 1.0% TDS for pre-October 2024 transactions', () => {
    const res = calculateSection194oTds({
      participantType: 'PRIVATE_LIMITED_COMPANY',
      grossSalesFacilitated: 1000000,
      priorSalesInSameFy: 0,
      hasValidPanOrAadhaar: true,
      transactionDateIsOnOrAfterOct1_2024: false,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRatePercent).toBe(1.0);
    expect(res.tdsAmount).toBe(10000);
    expect(res.netPayoutToSeller).toBe(990000);
  });

  it('exempts Individual/HUF sellers whose cumulative sales do not exceed ₹5,00,000 with PAN', () => {
    const res = calculateSection194oTds({
      participantType: 'INDIVIDUAL_OR_HUF',
      grossSalesFacilitated: 200000,
      priorSalesInSameFy: 250000, // Total 4.5 Lakhs <= 5 Lakhs
      hasValidPanOrAadhaar: true,
      transactionDateIsOnOrAfterOct1_2024: true,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.tdsAmount).toBe(0);
    expect(res.netPayoutToSeller).toBe(200000);
    expect(res.exemptionGround).toContain('do not exceed statutory ₹5,00,000 threshold');
  });

  it('applies 5% penal TDS under Section 206AA proviso when PAN is missing', () => {
    const res = calculateSection194oTds({
      participantType: 'INDIVIDUAL_OR_HUF',
      grossSalesFacilitated: 100000,
      priorSalesInSameFy: 0,
      hasValidPanOrAadhaar: false,
      transactionDateIsOnOrAfterOct1_2024: true,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRatePercent).toBe(5.0);
    expect(res.tdsAmount).toBe(5000);
    expect(res.netPayoutToSeller).toBe(95000);
  });

  it('applies TDS from Rupee 1 on corporate sellers without any ₹5L threshold', () => {
    const res = calculateSection194oTds({
      participantType: 'PRIVATE_LIMITED_COMPANY',
      grossSalesFacilitated: 50000,
      priorSalesInSameFy: 0,
      hasValidPanOrAadhaar: true,
      transactionDateIsOnOrAfterOct1_2024: true,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRatePercent).toBe(0.1);
    expect(res.tdsAmount).toBe(50);
  });
});
