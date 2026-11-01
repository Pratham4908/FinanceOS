import { calculateSection194daInsuranceTds } from "../lib/section194daLifeInsuranceTds";

describe("Section 194DA Life Insurance Maturity Payout TDS (Feature 194)", () => {
  it("should exempt payouts that qualify under Section 10(10D)", () => {
    const res = calculateSection194daInsuranceTds({
      maturityPayoutAmount: 1500000,
      totalPremiumsPaid: 500000,
      isExemptUnderSection10_10D: true,
      hasValidPan: true,
      hasSubmittedForm15G15H: false,
    });
    expect(res.isTdsApplicable).toBe(false);
    expect(res.isSection10_10DExempt).toBe(true);
    expect(res.tdsAmount).toBe(0);
    expect(res.netMaturityDisbursed).toBe(1500000);
  });

  it("should not deduct TDS if total payout is under ₹1,00,000 threshold", () => {
    const res = calculateSection194daInsuranceTds({
      maturityPayoutAmount: 95000,
      totalPremiumsPaid: 60000,
      isExemptUnderSection10_10D: false,
      hasValidPan: true,
      hasSubmittedForm15G15H: false,
    });
    expect(res.isTdsApplicable).toBe(false);
    expect(res.tdsAmount).toBe(0);
  });

  it("should calculate 5% TDS only on the net income component, NOT gross amount", () => {
    // Gross payout = 10,00,000; Total Premiums = 7,00,000; Net Income = 3,00,000
    // 5% TDS on 3,00,000 = 15,000
    const res = calculateSection194daInsuranceTds({
      maturityPayoutAmount: 1000000,
      totalPremiumsPaid: 700000,
      isExemptUnderSection10_10D: false,
      hasValidPan: true,
      hasSubmittedForm15G15H: false,
    });
    expect(res.isTdsApplicable).toBe(true);
    expect(res.netIncomeComponent).toBe(300000);
    expect(res.tdsRate).toBe(5);
    expect(res.tdsAmount).toBe(15000);
    expect(res.netMaturityDisbursed).toBe(985000); // 10,00,000 - 15,000
  });

  it("should charge 20% penal TDS if PAN is missing", () => {
    const res = calculateSection194daInsuranceTds({
      maturityPayoutAmount: 500000,
      totalPremiumsPaid: 300000,
      isExemptUnderSection10_10D: false,
      hasValidPan: false,
      hasSubmittedForm15G15H: false,
    });
    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRate).toBe(20);
    expect(res.netIncomeComponent).toBe(200000);
    expect(res.tdsAmount).toBe(40000); // 20% of 200,000
    expect(res.netMaturityDisbursed).toBe(460000);
  });
});
