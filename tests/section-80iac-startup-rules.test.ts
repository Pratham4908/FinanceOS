import {
  calculateSection80iacDeduction,
  STARTUP_80IAC_TURNOVER_CAP,
} from '../lib/section80iacStartupRules';

describe('Feature 336: Section 80-IAC Start-Up 100% Tax Holiday Engine', () => {
  it('approves 100% tax holiday for DPIIT-certified Pvt Ltd start-up within 10-year window', () => {
    const res = calculateSection80iacDeduction({
      incorporationDateIsWithinEligibleWindow: true,
      isCompanyOrLlp: true,
      yearsSinceIncorporation: 4, // Year 4 of 10
      isYearWithinChosen3YearBlock: true,
      hasDpiitImbCertificate: true,
      maxTurnoverInAnyPreviousYear: 180000000, // ₹18 Crores <= ₹100 Crores
      netEligibleProfits: 35000000, // ₹3.5 Crores
      grossTotalIncome: 35000000,
      taxSlabRate: 0.25,
    });

    expect(res.isEligible).toBe(true);
    expect(res.deductibleAmount).toBe(35000000);
    expect(res.remainingTaxableIncome).toBe(0);
    expect(res.taxSaved).toBe(Math.round(35000000 * 0.25 * 1.04));
  });

  it('rejects start-up if turnover in any previous year exceeded ₹100 Crores', () => {
    const res = calculateSection80iacDeduction({
      incorporationDateIsWithinEligibleWindow: true,
      isCompanyOrLlp: true,
      yearsSinceIncorporation: 5,
      isYearWithinChosen3YearBlock: true,
      hasDpiitImbCertificate: true,
      maxTurnoverInAnyPreviousYear: 1050000000, // ₹105 Crores > ₹100 Cr
      netEligibleProfits: 50000000,
      grossTotalIncome: 50000000,
      taxSlabRate: 0.25,
    });

    expect(res.isEligible).toBe(false);
    expect(res.deductibleAmount).toBe(0);
    expect(res.disqualificationReason).toContain('exceeding the statutory ₹100 Crore cap');
  });

  it('rejects start-up lacking DPIIT Inter-Ministerial Board (IMB) certificate', () => {
    const res = calculateSection80iacDeduction({
      incorporationDateIsWithinEligibleWindow: true,
      isCompanyOrLlp: true,
      yearsSinceIncorporation: 3,
      isYearWithinChosen3YearBlock: true,
      hasDpiitImbCertificate: false, // No IMB certificate
      maxTurnoverInAnyPreviousYear: 20000000,
      netEligibleProfits: 10000000,
      grossTotalIncome: 10000000,
      taxSlabRate: 0.25,
    });

    expect(res.isEligible).toBe(false);
    expect(res.disqualificationReason).toContain('Inter-Ministerial Board');
  });

  it('disqualifies sole proprietorships and partnership firms', () => {
    const res = calculateSection80iacDeduction({
      incorporationDateIsWithinEligibleWindow: true,
      isCompanyOrLlp: false, // Sole proprietorship
      yearsSinceIncorporation: 2,
      isYearWithinChosen3YearBlock: true,
      hasDpiitImbCertificate: true,
      maxTurnoverInAnyPreviousYear: 10000000,
      netEligibleProfits: 5000000,
      grossTotalIncome: 5000000,
      taxSlabRate: 0.3,
    });

    expect(res.isEligible).toBe(false);
    expect(res.disqualificationReason).toContain('exclusively to incorporated Private Limited Companies or LLPs');
  });

  it('rejects claim beyond the 10-year statutory window', () => {
    const res = calculateSection80iacDeduction({
      incorporationDateIsWithinEligibleWindow: true,
      isCompanyOrLlp: true,
      yearsSinceIncorporation: 11, // > 10 years
      isYearWithinChosen3YearBlock: true,
      hasDpiitImbCertificate: true,
      maxTurnoverInAnyPreviousYear: 50000000,
      netEligibleProfits: 20000000,
      grossTotalIncome: 20000000,
      taxSlabRate: 0.25,
    });

    expect(res.isEligible).toBe(false);
    expect(res.disqualificationReason).toContain('10-year window');
  });
});
