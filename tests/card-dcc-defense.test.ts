import { calculateDccDefense } from '../lib/cardDccDefense';

describe('calculateDccDefense (Feature 142)', () => {
  it('correctly calculates DCC loss for $1,000 USD foreign spend at ₹84/USD', () => {
    const report = calculateDccDefense({
      transactionAmountForeignCurrency: 1000,
      baseInterbankExchangeRateInr: 84.0,
      merchantDccMarkupPct: 5.5,
      indianBankDccFeePct: 1.0,
      cardStandardForexMarkupPct: 2.0,
    });

    expect(report.trueInterbankCostInr).toBe(84000);
    expect(report.dccTotalCostInr).toBeGreaterThan(89000);
    expect(report.localCurrencyTotalCostInr).toBeLessThan(86500);
    expect(report.directDccLossInr).toBeGreaterThan(3000); // Saves > ₹3,000!
    expect(report.percentageRipOffPct).toBeGreaterThan(3.5);
    expect(report.recommendation).toContain('ALWAYS PAY IN LOCAL CURRENCY');
  });
});

