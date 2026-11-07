import { calculateSection194eTds } from '../lib/section194eSportsmanTdsRules';

describe('Feature 274: Section 194E Non-Resident Sportsman TDS Rules', () => {
  it('deducts 20% base + 4% cess (20.8%) on payments to non-resident athletes/entertainers', () => {
    const res = calculateSection194eTds({
      grossPaymentAmount: 5000000, // ₹50 Lakhs
      payeeType: 'NON_RESIDENT_SPORTSMAN',
      isPayeeIndianCitizen: false,
      incomeType: 'GAME_OR_SPORT_PARTICIPATION',
      hasValidPan: true,
      surchargePercent: 0,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.statutoryBaseRatePercent).toBe(20.0);
    expect(res.effectiveTdsRatePercent).toBe(20.8);
    expect(res.tdsAmountToDeduct).toBe(1040000);
    expect(res.netPayoutToNonResident).toBe(3960000);
    expect(res.complianceFilingForm).toBe('FORM_27Q');
  });

  it('exempts Indian citizens from Section 194E', () => {
    const resIndian = calculateSection194eTds({
      grossPaymentAmount: 1000000,
      payeeType: 'NON_RESIDENT_SPORTSMAN',
      isPayeeIndianCitizen: true,
      incomeType: 'ADVERTISEMENT_OR_ENDORSEMENT',
      hasValidPan: true,
    });

    expect(resIndian.isTdsApplicable).toBe(false);
    expect(resIndian.tdsAmountToDeduct).toBe(0);
    expect(resIndian.complianceFilingForm).toBe('INAPPLICABLE');
  });
});

