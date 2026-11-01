import { calculateForexRemittance, PURPOSE_CODES } from "../lib/forexRemittanceTracker";

describe("Feature 73: Freelance Multi-Currency Inward Remittance & FIRC / Forex Tracker", () => {
  it("calculates $5,000 USD remittance with markup loss in bank SWIFT vs fintech", () => {
    const bankReport = calculateForexRemittance({
      invoiceAmountForeignCurrency: 5000,
      currency: "USD",
      interbankExchangeRateInr: 84.0,
      receivingChannel: "traditional_bank_swift",
      purposeCode: "P0802",
    });

    expect(bankReport.realMarketValueInr).toBe(420000); // $5k * 84
    expect(bankReport.forexMarkupLossInr).toBeGreaterThan(8000); // Bank markup + fee
    expect(bankReport.gstLutStatus.isZeroRatedExport).toBe(true);
    expect(bankReport.gstLutStatus.gstSavedInr).toBe(75600); // 18% of 420k saved by LUT
    expect(bankReport.purposeCodeDescription).toContain("Software");

    // Compare with fintech:
    const fintechReport = calculateForexRemittance({
      invoiceAmountForeignCurrency: 5000,
      currency: "USD",
      interbankExchangeRateInr: 84.0,
      receivingChannel: "fintech_direct_wise_skydo",
    });
    expect(fintechReport.forexMarkupLossInr).toBeLessThan(bankReport.forexMarkupLossInr * 0.25);
    expect(fintechReport.actualRealizedInr).toBeGreaterThan(bankReport.actualRealizedInr);
  });

  it("exports valid purpose codes", () => {
    expect(PURPOSE_CODES["P0802"]).toBeDefined();
    expect(PURPOSE_CODES["P1007"]).toBeDefined();
  });
});

