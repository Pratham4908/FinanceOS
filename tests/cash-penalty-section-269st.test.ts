import { evaluateSection269stCashPenalty, SECTION_269ST_THRESHOLD_INR } from '../lib/cashPenaltySection269st';

describe('evaluateSection269stCashPenalty (Feature 153)', () => {
  it('flags 100% Section 271DA penalty on ₹3,50,000 cash receipt', () => {
    const report = evaluateSection269stCashPenalty({
      cashReceivedAmountInr: 350000,
      hasAccountPayeeDigitalReceipt: false,
    });

    expect(report.isIllegalUnder269st).toBe(true);
    expect(report.statutoryLimitInr).toBe(SECTION_269ST_THRESHOLD_INR);
    expect(report.potentialPenaltySection271DaInr).toBe(350000); // 100% penalty
    expect(report.riskSeverity).toBe('CATASTROPHIC_100_PERCENT_PENALTY');
    expect(report.statutoryAdvisory).toContain('ILLEGAL UNDER SECTION 269ST');
  });

  it('allows cash receipts under ₹2,00,000 without penalty', () => {
    const report = evaluateSection269stCashPenalty({
      cashReceivedAmountInr: 180000,
      hasAccountPayeeDigitalReceipt: false,
    });

    expect(report.isIllegalUnder269st).toBe(false);
    expect(report.potentialPenaltySection271DaInr).toBe(0);
    expect(report.riskSeverity).toBe('ZERO_COMPLIANT');
  });

  it('clears large amounts if received via digital banking channels', () => {
    const report = evaluateSection269stCashPenalty({
      cashReceivedAmountInr: 500000,
      hasAccountPayeeDigitalReceipt: true, // RTGS / Bank transfer
    });

    expect(report.isIllegalUnder269st).toBe(false);
    expect(report.potentialPenaltySection271DaInr).toBe(0);
  });
});
