import { scanUpiSafety } from "../lib/upiFraudDetector";

describe("Feature 45: UPI Merchant & Fraud Detection Scanner", () => {
  it("detects fake KYC phishing handles and flags critical threat", () => {
    const result = scanUpiSafety("sbi-kyc-verification@okaxis");
    expect(result.threatLevel).toBe("critical");
    expect(result.isFakeAuthorityOrKyc).toBe(true);
    expect(result.matchedFlags.length).toBeGreaterThan(0);
    expect(result.recommendation).toContain("HIGH FRAUD ALERT");
  });

  it("identifies UPI collect request PIN traps", () => {
    const result = scanUpiSafety("upi://pay?pa=scammer99@ybl&pn=OlxBuyer&am=15000&note=Enter pin to receive money");
    expect(result.isCollectRequestTrap).toBe(true);
    expect(result.threatLevel).toBe("critical");
    expect(result.threatScore).toBeGreaterThanOrEqual(75);
  });

  it("marks normal individual or merchant VPAs as safe", () => {
    const result = scanUpiSafety("swiggy@icici");
    expect(result.threatLevel).toBe("safe");
    expect(result.threatScore).toBeLessThan(30);
  });
});

