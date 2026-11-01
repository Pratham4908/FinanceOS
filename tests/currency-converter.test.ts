import {
  convertCurrency,
  calculateFxMarkup,
  getCurrency,
  SUPPORTED_CURRENCIES,
} from "../lib/currencyConverter";

describe("Feature 30: Multi-Currency FX Converter & Travel Wallet Mode", () => {
  it("converts USD to INR and INR to USD accurately", () => {
    // 100 USD at 84.15 = 8,415 INR
    const inr = convertCurrency(100, "USD", "INR");
    expect(inr).toBe(8415);

    // 8,415 INR to USD = 100 USD
    const usd = convertCurrency(8415, "INR", "USD");
    expect(usd).toBe(100);

    // Same currency conversion returns original amount
    expect(convertCurrency(500, "INR", "INR")).toBe(500);
  });

  it("calculates credit card foreign markup fee correctly", () => {
    // 100 USD at 84.15 rate = 8415 INR base
    // At 3.5% markup: 8415 * 0.035 = 294.53 INR fee -> Total = 8709.53 INR
    const markup = calculateFxMarkup(100, "USD", 3.5);
    expect(markup.baseInr).toBe(8415);
    expect(markup.markupInr).toBe(294.53);
    expect(markup.totalInr).toBe(8709.53);
    expect(markup.effectiveRate).toBe(87.1);
  });

  it("provides valid supported currency rates metadata", () => {
    expect(SUPPORTED_CURRENCIES.length).toBeGreaterThanOrEqual(8);
    const usd = getCurrency("USD");
    expect(usd.code).toBe("USD");
    expect(usd.rateToInr).toBe(84.15);
    expect(usd.symbol).toBe("$");

    // Fallback on unknown code
    const fallback = getCurrency("UNKNOWN");
    expect(fallback.code).toBe("INR");
  });
});

