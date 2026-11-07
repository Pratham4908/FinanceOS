import { evaluateSgbLoanCollateral } from "../lib/sgbLoanCollateralMatrix";

describe("SGB Loan Collateral & RBI Haircut Matrix (Feature 214)", () => {
  it("should approve loan within 75% LTV limit and preserve sovereign coupon", () => {
    // 100g @ 7,600 = 760,000 market value
    // Max 75% loan = 570,000. Requested: 400,000
    // Issue price = 4,000 -> Annual 2.5% coupon = 100 * 4,000 * 2.5% = 10,000
    const res = evaluateSgbLoanCollateral({
      unitsGrams: 100,
      prevailingIbjaGoldPricePerGram: 7600,
      issuePricePerGram: 4000,
      requestedLoanAmount: 400000,
      lenderType: "SCHEDULED_COMMERCIAL_BANK",
    });
    expect(res.isLoanApproved).toBe(true);
    expect(res.totalCollateralMarketValue).toBe(760000);
    expect(res.regulatoryMaxLtvPercent).toBe(75);
    expect(res.maximumSanctionableLoan).toBe(570000);
    expect(res.sanctionedLoanAmount).toBe(400000);
    expect(res.unutilizedPledgeBuffer).toBe(170000);
    expect(res.annualSovereignCouponPreserved).toBe(10000);
    expect(res.depositoryLienStatus).toBe("LIEN_MARKED_NSDL_CDSL_OR_EKUBER");
  });

  it("should cap loan at 75% LTV when borrower requests amount in excess of collateral cap", () => {
    const res = evaluateSgbLoanCollateral({
      unitsGrams: 50,
      prevailingIbjaGoldPricePerGram: 7000, // 350,000 market value
      issuePricePerGram: 3800,
      requestedLoanAmount: 300000, // exceeds 75% LTV (262,500)
      lenderType: "NBFC",
    });
    expect(res.isLoanApproved).toBe(false);
    expect(res.totalCollateralMarketValue).toBe(350000);
    expect(res.maximumSanctionableLoan).toBe(262500); // 75% of 350,000
    expect(res.sanctionedLoanAmount).toBe(262500);
    expect(res.unutilizedPledgeBuffer).toBe(0);
  });
});

