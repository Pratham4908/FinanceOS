import { calculateCryptoTax, CRYPTO_TDS_THRESHOLD_SPECIFIED } from "../lib/cryptoSection194s";

describe("Section 194S Crypto 1% TDS & Flat 31.2% Tax Shield", () => {
  it("enforces harsh zero-setoff rule: taxes profitable trade while ignoring loss-making trade", () => {
    const report = calculateCryptoTax({
      trades: [
        { id: "1", coinName: "Bitcoin", saleProceedsInr: 100000, costOfAcquisitionInr: 60000 }, // Profit = 40,000
        { id: "2", coinName: "Ethereum", saleProceedsInr: 50000, costOfAcquisitionInr: 80000 }, // Loss = 30,000
      ],
      isSpecifiedPerson: true,
    });

    expect(report.totalSaleProceedsInr).toBe(150000);
    expect(report.profitableTradesGainsInr).toBe(40000);
    expect(report.lossMakingTradesLossInr).toBe(30000);
    // Taxable is full 40k (loss of 30k CANNOT offset gain!)
    expect(report.taxableGainsUnderSection115bbhInr).toBe(40000);
    expect(report.totalTaxPayableAt31_2PctInr).toBe(12480); // 40k * 31.2%
    // 1% TDS on 150,000 = 1,500
    expect(report.total1PctTdsDeductedInr).toBe(1500);
    expect(report.netBalanceTaxPayableInr).toBe(12480 - 1500);
  });
});

