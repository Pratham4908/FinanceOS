import { calculateSection54CapitalGains } from "../lib/section54CapitalGains";

describe("Section 54 / 54F Capital Gains Reinvestment Shield", () => {
  it("computes 100% Section 54 exemption when entire LTCG is reinvested into new home", () => {
    const report = calculateSection54CapitalGains({
      assetTypeSold: "residential_house",
      netSaleConsiderationInr: 15000000, // 1.5 Cr
      longTermCapitalGainsInr: 6000000, // 60 Lakhs
      reinvestmentAmountInNewHouseInr: 7500000, // 75 Lakhs reinvested
      reinvestmentTimelineMonths: 18,
    });

    expect(report.applicableSection).toBe("Section 54 (Residential)");
    expect(report.isEligible).toBe(true);
    expect(report.exemptCapitalGainsInr).toBe(6000000);
    expect(report.taxableCapitalGainsInr).toBe(0);
    expect(report.taxSavedAt12_5PctInr).toBe(750000); // 12.5% of 60L
  });

  it("calculates Section 54F proportional exemption when selling land/gold", () => {
    const report = calculateSection54CapitalGains({
      assetTypeSold: "other_asset_land_gold_equity",
      netSaleConsiderationInr: 10000000, // 1 Cr
      longTermCapitalGainsInr: 4000000, // 40 Lakhs
      reinvestmentAmountInNewHouseInr: 5000000, // 50 Lakhs reinvested (50% of consideration)
      reinvestmentTimelineMonths: 12,
      ownsMoreThanOneHouseAtSale: false,
    });

    expect(report.applicableSection).toBe("Section 54F (Any Capital Asset)");
    // 50% of 40 Lakhs LTCG is exempt = 20 Lakhs
    expect(report.exemptCapitalGainsInr).toBe(2000000);
    expect(report.taxableCapitalGainsInr).toBe(2000000);
  });
});

