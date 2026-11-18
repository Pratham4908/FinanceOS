import {
  evaluateSection194kDividendTds,
  SEC_194K_STATUTORY_THRESHOLD,
  SEC_194K_STANDARD_RATE,
} from "../lib/section194kMfDividendTdsRules";

describe("Feature 310: Section 194K Mutual Fund Dividend TDS Rules", () => {
  it("should deduct 10% TDS when annual mutual fund dividend exceeds ₹5,000", () => {
    const res = evaluateSection194kDividendTds({
      mutualFundAmcName: "SBI Mutual Fund",
      dividendAmountToCredit: 12000,
      priorDividendsPaidBySameAmcInFy: 0,
      isCapitalGainsRedemption: false,
      hasSubmittedForm15Gor15H: false,
      hasValidPan: true,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRatePercent).toBe(10.0);
    expect(res.tdsAmount).toBe(1200); // 10% of 12,000
    expect(res.netDividendPayable).toBe(10800);
    expect(res.isExemptCapitalGains).toBe(false);
  });

  it("should exempt mutual fund dividend within ₹5,000 threshold", () => {
    const res = evaluateSection194kDividendTds({
      mutualFundAmcName: "HDFC Mutual Fund",
      dividendAmountToCredit: 4500,
      priorDividendsPaidBySameAmcInFy: 0,
      isCapitalGainsRedemption: false,
      hasSubmittedForm15Gor15H: false,
      hasValidPan: true,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.tdsAmount).toBe(0);
    expect(res.netDividendPayable).toBe(4500);
  });

  it("should completely exclude capital gains redemptions under Second Proviso", () => {
    const res = evaluateSection194kDividendTds({
      mutualFundAmcName: "ICICI Prudential MF",
      dividendAmountToCredit: 50000,
      priorDividendsPaidBySameAmcInFy: 0,
      isCapitalGainsRedemption: true, // Capital gains, not dividend
      hasSubmittedForm15Gor15H: false,
      hasValidPan: true,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.isExemptCapitalGains).toBe(true);
    expect(res.tdsAmount).toBe(0);
  });

  it("should waive TDS when Form 15G or 15H is submitted", () => {
    const res = evaluateSection194kDividendTds({
      mutualFundAmcName: "Nippon India MF",
      dividendAmountToCredit: 25000,
      priorDividendsPaidBySameAmcInFy: 0,
      isCapitalGainsRedemption: false,
      hasSubmittedForm15Gor15H: true, // Form 15G/15H on record
      hasValidPan: true,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.isForm15G15HWaiverApplied).toBe(true);
    expect(res.tdsAmount).toBe(0);
  });
});

