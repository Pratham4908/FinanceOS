import { calculateCbdcWallet } from "../lib/cbdcDigitalRupee";

describe("Digital Rupee (e₹ - CBDC) Wallet Balance & Token Breakdown", () => {
  it("calculates exact wallet valuation across official RBI currency note denominations", () => {
    const report = calculateCbdcWallet({
      twoRupeesCount: 5, // 10
      fiveRupeesCount: 4, // 20
      tenRupeesCount: 10, // 100
      twentyRupeesCount: 5, // 100
      fiftyRupeesCount: 4, // 200
      oneHundredRupeesCount: 8, // 800
      twoHundredRupeesCount: 2, // 400
      fiveHundredRupeesCount: 6, // 3000
    });

    expect(report.totalBalanceInr).toBe(4630);
    expect(report.totalTokensCount).toBe(44);
    expect(report.merchantMdrFeeChargedInr).toBe(0);
    expect(report.offlinePaymentCapable).toBe(true);
  });
});

