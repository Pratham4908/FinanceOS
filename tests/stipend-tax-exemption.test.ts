import { evaluateStipendTaxExemption } from "../lib/stipendTaxExemption";

describe("Apprenticeship / PM Internship Stipend Section 10(16) Exemption", () => {
  it("qualifies PM Internship Scheme stipend + grant as 100% tax free under Section 10(16)", () => {
    const report = evaluateStipendTaxExemption({
      monthlyStipendInr: 5000,
      durationMonths: 12,
      oneTimeGrantInr: 6000, // Total = 66,000
      isGrantedForEducationalTraining: true,
    });

    expect(report.totalAnnualStipendInr).toBe(66000);
    expect(report.isFullyExemptUnderSection10_16).toBe(true);
    expect(report.taxableStipendInr).toBe(0);
    expect(report.applicableTdsUnderSection194J).toBe(0);
    expect(report.exemptionProvision).toContain("Section 10(16): 100% Tax-Free");
  });

  it("taxes commercial stipend not linked to educational training", () => {
    const report = evaluateStipendTaxExemption({
      monthlyStipendInr: 40000,
      durationMonths: 6,
      isGrantedForEducationalTraining: false,
    });

    expect(report.isFullyExemptUnderSection10_16).toBe(false);
    expect(report.taxableStipendInr).toBe(240000);
    expect(report.applicableTdsUnderSection194J).toBe(24000); // 10% TDS
  });
});

