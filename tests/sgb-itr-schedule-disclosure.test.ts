import { generateSgbItrDisclosureGuidance } from '../lib/sgbItrScheduleDisclosure';

describe('Feature 247: SGB ITR Schedule Disclosure Sentinel', () => {
  it('should categorize SGB transactions into Schedule OS, Schedule EI, and Schedule CG', () => {
    const res = generateSgbItrDisclosureGuidance({
      totalCouponInterestReceivedInFy: 25000,
      capitalGainOnRbiRedemption: 350000,
      capitalGainOnStockExchangeSale: 80000,
      stockExchangeHoldingPeriodMonths: 15, // > 12m = LTCG
      taxpayerSlabRatePercent: 30,
    });

    expect(res.scheduleOsReporting.taxableAmount).toBe(25000);
    expect(res.scheduleOsReporting.taxLiabilityEstimate).toBe(Math.round(25000 * 0.312));

    expect(res.scheduleEiReporting.exemptAmount).toBe(350000);
    expect(res.scheduleEiReporting.taxRateDescription).toContain('0%');

    expect(res.scheduleCgReporting.taxableGainAmount).toBe(80000);
    expect(res.scheduleCgReporting.applicableTaxRatePercent).toBe(12.5);
    expect(res.scheduleCgReporting.taxLiabilityEstimate).toBe(10000); // 12.5% of 80k
  });
});

