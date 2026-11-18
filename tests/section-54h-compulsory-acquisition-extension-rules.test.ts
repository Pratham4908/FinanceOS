import { calculateSection54hCompensationExtension } from "../lib/section54hCompulsoryAcquisitionExtensionRules";

describe("Feature 359: Section 54H Reinvestment Extension in Compulsory Acquisition Sentinel", () => {
  it("reckons Section 54EC 6-month bond window from receipt of compensation, preserving exemption years after acquisition", () => {
    const res = calculateSection54hCompensationExtension({
      isCompulsoryAcquisitionByGovernment: true,
      compensationAmountReceived: 5000000,
      longTermCapitalGain: 5000000,
      dateOfAcquisitionTransferYearsAgo: 3, // Government took land 3 years ago
      monthsElapsedSinceReceiptOfCompensation: 4, // Compensation received 4 months ago (<= 6 months)
      reinvestmentTarget: "SECTION_54EC_BONDS_6_MONTHS",
      actualAmountReinvested: 5000000,
    });

    expect(res.isSection54hApplicable).toBe(true);
    expect(res.statutoryWindowReckonedFrom).toBe("DATE_OF_COMPENSATION_RECEIPT");
    expect(res.permissibleReinvestmentMonths).toBe(6);
    expect(res.isReinvestmentWithinSection54hWindow).toBe(true);
    expect(res.exemptCapitalGain).toBe(5000000);
    expect(res.taxableCapitalGain).toBe(0);
  });

  it("grants 24 months window from compensation receipt for purchasing residential house under Section 54", () => {
    const res = calculateSection54hCompensationExtension({
      isCompulsoryAcquisitionByGovernment: true,
      compensationAmountReceived: 12000000,
      longTermCapitalGain: 8000000,
      dateOfAcquisitionTransferYearsAgo: 4,
      monthsElapsedSinceReceiptOfCompensation: 18, // <= 24 months
      reinvestmentTarget: "SECTION_54_HOUSE_PURCHASE_2_YEARS",
      actualAmountReinvested: 8000000,
    });

    expect(res.isReinvestmentWithinSection54hWindow).toBe(true);
    expect(res.permissibleReinvestmentMonths).toBe(24);
    expect(res.exemptCapitalGain).toBe(8000000);
  });

  it("disqualifies voluntary transfers from Section 54H receipt-date relief", () => {
    const res = calculateSection54hCompensationExtension({
      isCompulsoryAcquisitionByGovernment: false, // Voluntary private sale
      compensationAmountReceived: 5000000,
      longTermCapitalGain: 5000000,
      dateOfAcquisitionTransferYearsAgo: 0,
      monthsElapsedSinceReceiptOfCompensation: 8,
      reinvestmentTarget: "SECTION_54EC_BONDS_6_MONTHS",
      actualAmountReinvested: 5000000,
    });

    expect(res.isSection54hApplicable).toBe(false);
    expect(res.statutoryWindowReckonedFrom).toBe("DATE_OF_TRANSFER");
    expect(res.exemptCapitalGain).toBe(0);
  });
});
