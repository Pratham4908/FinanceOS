export interface CurrencyRate {
  code: string;
  name: string;
  symbol: string;
  flag: string;
  rateToInr: number; // 1 unit of foreign currency = X INR
}

export const SUPPORTED_CURRENCIES: CurrencyRate[] = [
  { code: "INR", name: "Indian Rupee", symbol: "₹", flag: "🇮🇳", rateToInr: 1.0 },
  { code: "USD", name: "US Dollar", symbol: "$", flag: "🇺🇸", rateToInr: 84.15 },
  { code: "EUR", name: "Euro", symbol: "€", flag: "🇪🇺", rateToInr: 91.20 },
  { code: "GBP", name: "British Pound", symbol: "£", flag: "🇬🇧", rateToInr: 109.40 },
  { code: "AED", name: "UAE Dirham", symbol: "د.إ", flag: "🇦🇪", rateToInr: 22.91 },
  { code: "JPY", name: "Japanese Yen", symbol: "¥", flag: "🇯🇵", rateToInr: 0.55 },
  { code: "SGD", name: "Singapore Dollar", symbol: "S$", flag: "🇸🇬", rateToInr: 63.80 },
  { code: "THB", name: "Thai Baht", symbol: "฿", flag: "🇹🇭", rateToInr: 2.48 },
  { code: "CAD", name: "Canadian Dollar", symbol: "C$", flag: "🇨🇦", rateToInr: 60.75 },
  { code: "AUD", name: "Australian Dollar", symbol: "A$", flag: "🇦🇺", rateToInr: 55.40 },
];

export function getCurrency(code: string): CurrencyRate {
  const found = SUPPORTED_CURRENCIES.find((c) => c.code.toUpperCase() === code.toUpperCase());
  return found || SUPPORTED_CURRENCIES[0];
}

export function convertCurrency(
  amount: number,
  fromCode: string,
  toCode: string
): number {
  if (amount <= 0) return 0;
  if (fromCode.toUpperCase() === toCode.toUpperCase()) return amount;

  const fromCurr = getCurrency(fromCode);
  const toCurr = getCurrency(toCode);

  // Convert to INR first, then to target currency
  const inInr = amount * fromCurr.rateToInr;
  const targetAmount = inInr / toCurr.rateToInr;

  return Math.round(targetAmount * 100) / 100;
}

export function calculateFxMarkup(
  foreignAmount: number,
  foreignCode: string,
  markupPercentage: number = 3.5
): {
  baseInr: number;
  markupInr: number;
  totalInr: number;
  effectiveRate: number;
} {
  const curr = getCurrency(foreignCode);
  const baseInr = foreignAmount * curr.rateToInr;
  const markupInr = baseInr * (markupPercentage / 100);
  const totalInr = baseInr + markupInr;
  const effectiveRate = foreignAmount > 0 ? totalInr / foreignAmount : curr.rateToInr;

  return {
    baseInr: Math.round(baseInr * 100) / 100,
    markupInr: Math.round(markupInr * 100) / 100,
    totalInr: Math.round(totalInr * 100) / 100,
    effectiveRate: Math.round(effectiveRate * 100) / 100,
  };
}

