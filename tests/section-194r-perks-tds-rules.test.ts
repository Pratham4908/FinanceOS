import { calculateSection194rTds } from '../lib/section194rPerksTdsRules';

describe('Feature 321: Section 194R Business Perks & Benefits TDS Rules', () => {
  it('deducts 10% TDS on dealer incentive trip exceeding ₹20,000 with PAN', () => {
    const res = calculateSection194rTds({
      perkType: 'DEALER_INCENTIVE_TRIP',
      perkFairMarketValue: 85000,
      priorPerksGivenInSameFy: 0,
      isBenefitWhollyInKind: true,
      hasRecipientValidPan: true,
      deductorIsIndividualOrHuf: false,
      deductorPrecedingYearTurnover: 50000000,
      isPrecedingTurnoverProfessional: false,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRatePercent).toBe(10);
    expect(res.tdsAmount).toBe(8500);
    expect(res.isWhollyInKindGuardActive).toBe(true);
    expect(res.advanceTaxChallanRequired).toBe(true);
  });

  it('deducts 20% penal TDS when recipient lacks PAN', () => {
    const res = calculateSection194rTds({
      perkType: 'ELECTRONIC_GADGET_OR_VEHICLE',
      perkFairMarketValue: 50000,
      priorPerksGivenInSameFy: 0,
      isBenefitWhollyInKind: true,
      hasRecipientValidPan: false,
      deductorIsIndividualOrHuf: false,
      deductorPrecedingYearTurnover: 50000000,
      isPrecedingTurnoverProfessional: false,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRatePercent).toBe(20);
    expect(res.tdsAmount).toBe(10000);
  });

  it('exempts aggregate perks below ₹20,000 statutory limit', () => {
    const res = calculateSection194rTds({
      perkType: 'INFLUENCER_FREE_SAMPLE_RETAINED',
      perkFairMarketValue: 15000,
      priorPerksGivenInSameFy: 0,
      isBenefitWhollyInKind: true,
      hasRecipientValidPan: true,
      deductorIsIndividualOrHuf: false,
      deductorPrecedingYearTurnover: 50000000,
      isPrecedingTurnoverProfessional: false,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.tdsAmount).toBe(0);
  });

  it('exempts small business individual deductors whose turnover <= ₹1 Crore', () => {
    const res = calculateSection194rTds({
      perkType: 'DEALER_INCENTIVE_TRIP',
      perkFairMarketValue: 60000,
      priorPerksGivenInSameFy: 0,
      isBenefitWhollyInKind: false,
      hasRecipientValidPan: true,
      deductorIsIndividualOrHuf: true,
      deductorPrecedingYearTurnover: 7500000, // ₹75 Lakhs <= ₹1 Cr
      isPrecedingTurnoverProfessional: false,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.tdsAmount).toBe(0);
    expect(res.exemptionGround).toContain('preceding FY is within statutory exemption');
  });

  it('completely excludes pure trade and cash commercial discounts from Section 194R', () => {
    const res = calculateSection194rTds({
      perkType: 'REBATE_OR_COMMERCIAL_DISCOUNT',
      perkFairMarketValue: 200000,
      priorPerksGivenInSameFy: 0,
      isBenefitWhollyInKind: false,
      hasRecipientValidPan: true,
      deductorIsIndividualOrHuf: false,
      deductorPrecedingYearTurnover: 80000000,
      isPrecedingTurnoverProfessional: false,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.exemptionGround).toContain('Cash discounts, sales discounts, and commercial rebates');
  });
});
