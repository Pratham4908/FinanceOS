export interface CorporateFdInput {
  depositAmountInr: number; // e.g. ₹5,00,000
  corporateFdRatePct: number; // e.g. 8.40% (Bajaj / Shriram)
  bankFdRatePct?: number; // default 7.10%
  tenureYears?: number; // 3 years
  creditRating: "AAA" | "AA+" | "AA" | "A";
  investorTaxSlabRatePct?: number;
}

export interface CorporateFdReport {
  depositAmountInr: number;
  corporateFdInterestInr: number;
  bankFdInterestInr: number;
  grossSpreadDifferentialInr: number;
  postTaxCorporateInterestInr: number;
  postTaxBankInterestInr: number;
  postTaxSpreadInr: number;
  dicgcInsuranceCoverInr: number; // ₹0 for Corporate FDs vs ₹5,00,000 for Bank FDs
  creditRiskVerdict: string;
}

/**
 * Compares AAA/AA+ Corporate Fixed Deposits against Scheduled Commercial Bank FDs.
 * Key differentiator: Corporate FDs DO NOT have DICGC ₹5 Lakh government deposit insurance!
 */
export function compareCorporateVsBankFd(input: CorporateFdInput): CorporateFdReport {
  const p = Math.max(1000, input.depositAmountInr);
  const corpRate = (input.corporateFdRatePct || 8.4) / 100;
  const bankRate = (input.bankFdRatePct ?? 7.1) / 100;
  const tenure = input.tenureYears ?? 3;
  const slabRate = ((input.investorTaxSlabRatePct ?? 30) / 100) * 1.04;

  // Simple annual compounding
  const corpGross = Math.round(p * Math.pow(1 + corpRate, tenure) - p);
  const bankGross = Math.round(p * Math.pow(1 + bankRate, tenure) - p);

  const corpPostTax = Math.round(corpGross * (1 - slabRate));
  const bankPostTax = Math.round(bankGross * (1 - slabRate));

  const postTaxSpread = corpPostTax - bankPostTax;

  let risk = "";
  if (input.creditRating === "AAA") {
    risk = "Highest safety (AAA). Premium NBFCs offer reliable yield, but lack DICGC ₹5 Lakh sovereign insurance.";
  } else {
    risk = `Rating ${input.creditRating} carries credit spread risk. Avoid placing >10% of debt portfolio in lower-rated deposits.`;
  }

  return {
    depositAmountInr: p,
    corporateFdInterestInr: corpGross,
    bankFdInterestInr: bankGross,
    grossSpreadDifferentialInr: corpGross - bankGross,
    postTaxCorporateInterestInr: corpPostTax,
    postTaxBankInterestInr: bankPostTax,
    postTaxSpreadInr: postTaxSpread,
    dicgcInsuranceCoverInr: 0, // No DICGC cover on corporate FDs!
    creditRiskVerdict: risk,
  };
}

