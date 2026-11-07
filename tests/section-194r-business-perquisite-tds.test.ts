import { calculateSection194rBusinessPerquisiteTds } from '../lib/section194rBusinessPerquisiteTds';

describe('Feature 257: Section 194R Business Perquisites TDS Sentinel', () => {
  it('deducts 10% TDS when perquisites exceed ₹20,000 threshold and flags in-kind release hold', () => {
    const res = calculateSection194rBusinessPerquisiteTds({
      fairMarketValueOfBenefitInKind: 75000,
      monetaryCashBenefitProvided: 0,
      aggregateBenefitsProvidedInFySoFar: 0,
      isProviderIndividualOrHufNonAudit: false,
      recipientProvidedPan: true,
      isBenefitInWhollyKindWithoutCashBuffer: true,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRatePercent).toBe(10);
    expect(res.tdsAmountToDeduct).toBe(7500);
    expect(res.releasePreconditionWarning).toContain('CANNOT be handed over');
  });

  it('exempts small business provider below audit threshold', () => {
    const res = calculateSection194rBusinessPerquisiteTds({
      fairMarketValueOfBenefitInKind: 50000,
      monetaryCashBenefitProvided: 0,
      aggregateBenefitsProvidedInFySoFar: 0,
      isProviderIndividualOrHufNonAudit: true,
      recipientProvidedPan: true,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.isProviderExemptUnderTurnoverProviso).toBe(true);
    expect(res.tdsAmountToDeduct).toBe(0);
  });
});

