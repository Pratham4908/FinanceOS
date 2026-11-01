import { calculateMedicalExpenditure80d } from '../lib/medicalExpenditure80d';

describe('Section 80D Senior Citizen Medical Expenditure Engine', () => {
  it('allows claiming direct medical expenditure for uninsured senior parents up to ₹50,000', () => {
    const report = calculateMedicalExpenditure80d({
      isSelfSeniorCitizen: false,
      selfHealthInsurancePremiumPaidInr: 20000,
      areParentsSeniorCitizens: true,
      parentsHealthInsurancePremiumPaidInr: 0, // Uninsured parents
      parentsDirectMedicalExpenditureInr: 65000, // Capped at ₹50,000
      preventiveHealthCheckupPaidInr: 5000,
      taxSlabRatePct: 30,
    });

    expect(report.selfFamilyDeductionClaimedInr).toBe(25000); // 20k + 5k
    expect(report.parentsDeductionClaimedInr).toBe(50000); // Capped at 50k
    expect(report.totalSection80dDeductionInr).toBe(75000);
    expect(report.uninsuredMedicalExpenditureUtilizedInr).toBe(50000);
    expect(report.annualTaxSavedInr).toBe(Math.round(75000 * 0.30 * 1.04));
  });

  it('allows maximum ₹1,00,000 combined deduction when both taxpayer and parents are senior citizens', () => {
    const report = calculateMedicalExpenditure80d({
      isSelfSeniorCitizen: true,
      selfDirectMedicalExpenditureInr: 50000,
      areParentsSeniorCitizens: true,
      parentsDirectMedicalExpenditureInr: 50000,
    });

    expect(report.totalSection80dDeductionInr).toBe(100000);
  });
});
