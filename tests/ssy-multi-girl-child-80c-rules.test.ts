import { evaluateSsyMultiGirlChildRules } from '../lib/ssyMultiGirlChild80cRules';

describe('Feature 246: SSY ₹1.5L Stacking & Multi-Girl Child Exemption Matrix', () => {
  it('should permit 3 SSY accounts when twins are born in second order with doctor certificate', () => {
    const res = evaluateSsyMultiGirlChildRules({
      girlChildrenAccounts: [
        { girlChildName: 'Aanya', depositAmountInFy: 50000, isMultipleBirthSecondOrFirstOrder: false, hasDoctorMedicalCertificate: false },
        { girlChildName: 'Bhavya (Twin 1)', depositAmountInFy: 50000, isMultipleBirthSecondOrFirstOrder: true, hasDoctorMedicalCertificate: true },
        { girlChildName: 'Chhavi (Twin 2)', depositAmountInFy: 50000, isMultipleBirthSecondOrFirstOrder: true, hasDoctorMedicalCertificate: true },
      ],
      otherSection80cInvestments: 20000,
      taxRegime: 'OLD_TAX_REGIME',
    });

    expect(res.isAllAccountsLegallyPermitted).toBe(true);
    expect(res.totalGirlChildrenCount).toBe(3);
    expect(res.permissibleAccountsCount).toBe(3);
    expect(res.disallowedAccountsCount).toBe(0);
    expect(res.eligibleSsyDepositsFor80c).toBe(150000);
    expect(res.approvedSection80cDeduction).toBe(150000);
    expect(res.unutilizedExcessSavings).toBe(20000);
  });

  it('should disallow 3rd account if no twin/triplet medical certificate is present', () => {
    const res = evaluateSsyMultiGirlChildRules({
      girlChildrenAccounts: [
        { girlChildName: 'First Daughter', depositAmountInFy: 50000, isMultipleBirthSecondOrFirstOrder: false, hasDoctorMedicalCertificate: false },
        { girlChildName: 'Second Daughter', depositAmountInFy: 50000, isMultipleBirthSecondOrFirstOrder: false, hasDoctorMedicalCertificate: false },
        { girlChildName: 'Third Daughter', depositAmountInFy: 50000, isMultipleBirthSecondOrFirstOrder: false, hasDoctorMedicalCertificate: false },
      ],
      otherSection80cInvestments: 0,
      taxRegime: 'OLD_TAX_REGIME',
    });

    expect(res.isAllAccountsLegallyPermitted).toBe(false);
    expect(res.permissibleAccountsCount).toBe(2);
    expect(res.disallowedAccountsCount).toBe(1);
    expect(res.eligibleSsyDepositsFor80c).toBe(100000); // 3rd account disallowed
  });
});

