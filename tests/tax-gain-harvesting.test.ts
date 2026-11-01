import { calculateTaxGainHarvesting, SECTION_112A_LTCG_EXEMPTION } from "../lib/taxGainHarvesting";

describe("Feature 85: Capital Gains Tax Harvesting & ₹1.25 Lakh Exemption Utilizer", () => {
  it("harvests full ₹1,25,000 exemption saving ₹15,625 tax when holdings have large unrealized gains", () => {
    const report = calculateTaxGainHarvesting({
      alreadyRealizedLtcgThisFinancialYearInr: 0,
      holdings: [
        {
          id: "1",
          name: "Nifty 50 Index Fund",
          unrealizedLtcgInr: 80000,
          currentValueInr: 300000,
          isEligibleLtcg: true,
        },
        {
          id: "2",
          name: "Tata Motors Shares",
          unrealizedLtcgInr: 95000,
          currentValueInr: 250000,
          isEligibleLtcg: true,
        },
      ],
    });

    expect(report.statutoryExemptionLimitInr).toBe(SECTION_112A_LTCG_EXEMPTION); // ₹1,25,000
    expect(report.remainingTaxFreeExemptionInr).toBe(125000);
    expect(report.directTaxSavedAt12_5PctInr).toBe(15625); // 12.5% of 1,25,000
    expect(report.harvestingCandidates).toHaveLength(2);
    expect(report.verdict).toContain("Harvest ₹1,25,000");
  });

  it("handles scenario where part of exemption is already utilized", () => {
    const report = calculateTaxGainHarvesting({
      alreadyRealizedLtcgThisFinancialYearInr: 50000,
      holdings: [
        {
          id: "1",
          name: "Parag Parikh Flexi Cap",
          unrealizedLtcgInr: 100000,
          currentValueInr: 400000,
          isEligibleLtcg: true,
        },
      ],
    });

    expect(report.remainingTaxFreeExemptionInr).toBe(75000); // 125k - 50k
    expect(report.directTaxSavedAt12_5PctInr).toBe(9375); // 12.5% of 75k
  });
});

