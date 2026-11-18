import {
  calculateSection80jjaaDeduction,
  SECTION_80JJAA_SALARY_CAP,
} from '../lib/section80jjaaEmploymentRules';

describe('Feature 341: Section 80JJAA New Employment 30% Deduction Engine', () => {
  it('grants 30% additional deduction per year for 3 years on qualifying regular employees', () => {
    const res = calculateSection80jjaaDeduction({
      isSubjectToSection44AbAudit: true,
      industrySector: 'GENERAL_MANUFACTURING_OR_SERVICES',
      hasNetWorkforceIncreaseOverPrecedingYear: true,
      hasFurnishedForm10DaAudit: true,
      newEmployees: [
        {
          employeeId: 'EMP01',
          monthlyEmoluments: 22000, // <= 25k
          daysEmployedInFy: 280, // >= 240
          participatesInEpf: true,
          isGovernmentPaidEps: false,
        },
        {
          employeeId: 'EMP02',
          monthlyEmoluments: 24000,
          daysEmployedInFy: 300,
          participatesInEpf: true,
          isGovernmentPaidEps: false,
        },
      ],
      corporateTaxRate: 0.25,
    });

    expect(res.isEligible).toBe(true);
    expect(res.qualifyingEmployeesCount).toBe(2);
    expect(res.disqualifiedEmployeesCount).toBe(0);
    expect(res.deductionPerYear30Percent).toBeGreaterThan(0);
    expect(res.total3YearCumulativeDeduction90Percent).toBe(res.deductionPerYear30Percent * 3);
  });

  it('strictly filters out employees with monthly emoluments exceeding ₹25,000', () => {
    const res = calculateSection80jjaaDeduction({
      isSubjectToSection44AbAudit: true,
      industrySector: 'GENERAL_MANUFACTURING_OR_SERVICES',
      hasNetWorkforceIncreaseOverPrecedingYear: true,
      hasFurnishedForm10DaAudit: true,
      newEmployees: [
        {
          employeeId: 'EMP_HIGH',
          monthlyEmoluments: 28000, // > 25k (Disqualified)
          daysEmployedInFy: 300,
          participatesInEpf: true,
          isGovernmentPaidEps: false,
        },
        {
          employeeId: 'EMP_OK',
          monthlyEmoluments: 20000,
          daysEmployedInFy: 260,
          participatesInEpf: true,
          isGovernmentPaidEps: false,
        },
      ],
      corporateTaxRate: 0.25,
    });

    expect(res.qualifyingEmployeesCount).toBe(1);
    expect(res.disqualifiedEmployeesCount).toBe(1);
  });

  it('applies relaxed 150-day threshold for apparel, footwear, and leather manufacturing', () => {
    const res = calculateSection80jjaaDeduction({
      isSubjectToSection44AbAudit: true,
      industrySector: 'APPAREL_FOOTWEAR_LEATHER',
      hasNetWorkforceIncreaseOverPrecedingYear: true,
      hasFurnishedForm10DaAudit: true,
      newEmployees: [
        {
          employeeId: 'EMP_APPAREL',
          monthlyEmoluments: 18000,
          daysEmployedInFy: 180, // >= 150 days (Qualified for apparel)
          participatesInEpf: true,
          isGovernmentPaidEps: false,
        },
      ],
      corporateTaxRate: 0.25,
    });

    expect(res.qualifyingEmployeesCount).toBe(1);
    expect(res.isEligible).toBe(true);
  });

  it('rejects claim if no net workforce expansion occurred over preceding year', () => {
    const res = calculateSection80jjaaDeduction({
      isSubjectToSection44AbAudit: true,
      industrySector: 'GENERAL_MANUFACTURING_OR_SERVICES',
      hasNetWorkforceIncreaseOverPrecedingYear: false, // No net addition
      hasFurnishedForm10DaAudit: true,
      newEmployees: [
        {
          employeeId: 'EMP01',
          monthlyEmoluments: 20000,
          daysEmployedInFy: 300,
          participatesInEpf: true,
          isGovernmentPaidEps: false,
        },
      ],
      corporateTaxRate: 0.25,
    });

    expect(res.isEligible).toBe(false);
    expect(res.disqualificationReason).toContain('no net increase in the total number of regular employees');
  });
});
