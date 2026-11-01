export interface DividendReceipt {
  companyOrFundName: string;
  grossDividendInr: number;
}

export interface DividendTaxConfig {
  dividends: DividendReceipt[];
  investorTaxSlabRatePct?: number; // e.g. 30% slab
}

export interface DividendTaxReport {
  totalGrossDividendsInr: number;
  totalTdsDeductedInr: number; // 10% TDS under Sec 194/194K on payouts exceeding ₹5,000
  totalIncomeTaxLiabilityInr: number; // at investor slab rate
  balanceTaxPayableInr: number; // tax liability - TDS already deducted
  netInHandDividendInr: number; // gross - tax liability
  effectiveTaxRatePct: number;
  companiesWithTdsDeductions: string[];
}

export const SECTION_194_TDS_THRESHOLD = 5000; // ₹5,000 threshold per company/fund house

/**
 * Calculates Indian Equity/Mutual Fund Dividend Tax & TDS under Sections 194 & 194K.
 */
export function calculateDividendTax(config: DividendTaxConfig): DividendTaxReport {
  const slabRate = ((config.investorTaxSlabRatePct ?? 30) / 100) * 1.04;

  let totalGross = 0;
  let totalTds = 0;
  const companiesWithTds: string[] = [];

  for (const item of config.dividends) {
    const gross = Math.max(0, item.grossDividendInr);
    totalGross += gross;

    // 10% TDS if dividend from a single company/AMC > ₹5,000
    if (gross > SECTION_194_TDS_THRESHOLD) {
      const tds = Math.round(gross * 0.1);
      totalTds += tds;
      companiesWithTds.push(item.companyOrFundName);
    }
  }

  const totalTaxLiability = Math.round(totalGross * slabRate);
  const balanceTaxPayable = Math.max(0, totalTaxLiability - totalTds);
  const netInHand = Math.max(0, totalGross - totalTaxLiability);
  const effectiveRate = totalGross > 0 ? Number(((totalTaxLiability / totalGross) * 100).toFixed(1)) : 0;

  return {
    totalGrossDividendsInr: totalGross,
    totalTdsDeductedInr: totalTds,
    totalIncomeTaxLiabilityInr: totalTaxLiability,
    balanceTaxPayableInr: balanceTaxPayable,
    netInHandDividendInr: netInHand,
    effectiveTaxRatePct: effectiveRate,
    companiesWithTdsDeductions: companiesWithTds,
  };
}

