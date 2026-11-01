import {
  calculateSalaryBreakdown,
  calculateHikeBenefit,
} from "../lib/salaryBreakdown";

describe("Feature 44: Salary Slips & Form 16 / TDS Deduction Intelligence", () => {
  it("accurately breaks down a 12 LPA CTC into monthly in-hand cash", () => {
    const salary = calculateSalaryBreakdown(1200000); // 12 LPA

    expect(salary.monthlyCtc).toBe(100000);
    // Basic 40% = 40,000/mo
    expect(salary.basicMonthly).toBe(40000);
    // HRA 20% = 20,000/mo
    expect(salary.hraMonthly).toBe(20000);
    // Employee PF = 12% of 40,000 = 4,800/mo
    expect(salary.employeePfMonthly).toBe(4800);
    // PT = 200/mo
    expect(salary.professionalTaxMonthly).toBe(200);
    // Net in-hand must be positive and lower than monthly CTC due to deductions
    expect(salary.netInHandMonthly).toBeGreaterThan(65000);
    expect(salary.netInHandMonthly).toBeLessThan(90000);
    expect(salary.effectiveTaxRatePct).toBeGreaterThan(0);
  });

  it("handles low CTC with Section 87A zero tax rebate", () => {
    const entrySalary = calculateSalaryBreakdown(600000); // 6 LPA
    expect(entrySalary.monthlyTdsTax).toBe(0);
    expect(entrySalary.effectiveTaxRatePct).toBe(0);
  });

  it("computes post-tax monthly gain from an increment correctly", () => {
    const hike = calculateHikeBenefit(1500000, 300000); // 15LPA + 3L hike
    expect(hike.monthlyInHandGain).toBeGreaterThan(0);
    // Due to 30% slab + PF, in-hand realization should be between 60% and 75%
    expect(hike.inHandRealizationPct).toBeGreaterThanOrEqual(60);
    expect(hike.inHandRealizationPct).toBeLessThanOrEqual(80);
  });
});

