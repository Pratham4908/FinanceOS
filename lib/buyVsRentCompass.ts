export interface BuyVsRentInput {
  propertyPriceInr: number; // e.g. ₹80,00,000
  downPaymentPct?: number; // 20%
  homeLoanInterestRatePct?: number; // 8.5%
  homeLoanTenureYears?: number; // 20 years
  monthlyRentInr: number; // e.g. ₹22,000
  annualRentEscalationPct?: number; // 5%
  propertyPriceAppreciationPct?: number; // 5.5%
  equityInvestmentReturnPct?: number; // 12%
}

export interface BuyVsRentReport {
  propertyPriceInr: number;
  downPaymentInr: number;
  monthlyHomeLoanEmiInr: number;
  initialMonthlyRentInr: number;
  monthlyOutflowDifferenceInr: number; // EMI - Rent (invested into equity when renting)
  totalPaidBuyingOver20YrsInr: number;
  totalPaidRentingOver20YrsInr: number;
  finalPropertyValueAt20YrsInr: number;
  finalRenterInvestmentPortfolioInr: number;
  netWorthAdvantageRentingInr: number; // Renter Portfolio - Property Value
  winner: "Renting & Investing the Difference" | "Buying Property";
  financialInsight: string;
}

/**
 * Calculates 20-Year Buy vs Rent Financial Compass.
 */
export function calculateBuyVsRentCompass(input: BuyVsRentInput): BuyVsRentReport {
  const price = Math.max(1000000, input.propertyPriceInr);
  const dpPct = (input.downPaymentPct ?? 20) / 100;
  const downPayment = Math.round(price * dpPct);
  const loanAmount = price - downPayment;

  const loanRate = (input.homeLoanInterestRatePct ?? 8.5) / 100 / 12;
  const tenureMonths = (input.homeLoanTenureYears ?? 20) * 12;

  // Monthly EMI = [P * r * (1+r)^n] / [(1+r)^n - 1]
  const emi = Math.round(
    (loanAmount * loanRate * Math.pow(1 + loanRate, tenureMonths)) /
      (Math.pow(1 + loanRate, tenureMonths) - 1)
  );

  const initialRent = Math.max(1000, input.monthlyRentInr);
  const rentEscalation = (input.annualRentEscalationPct ?? 5) / 100;
  const propertyCagr = (input.propertyPriceAppreciationPct ?? 5.5) / 100;
  const equityCagr = (input.equityInvestmentReturnPct ?? 12) / 100;

  // Buying: Total paid over 20 years = Down payment + (EMI * tenureMonths) + 1% maintenance/yr
  const totalEmiPaid = emi * tenureMonths;
  const totalMaintenance = Math.round(price * 0.01 * 20);
  const totalPaidBuying = downPayment + totalEmiPaid + totalMaintenance;

  // Final Property Value
  const finalPropertyValue = Math.round(price * Math.pow(1 + propertyCagr, 20));

  // Renting:
  // Starts with downPayment invested in equity compounding at 12%
  let renterPortfolio = downPayment;
  let totalPaidRenting = 0;
  let currentRent = initialRent;

  for (let yr = 1; yr <= 20; yr++) {
    const annualRent = currentRent * 12;
    totalPaidRenting += annualRent;

    // Monthly savings = (EMI + Maintenance/12) - currentRent
    const monthlyMaintenance = (price * 0.01) / 12;
    const monthlySavings = emi + monthlyMaintenance - currentRent;
    const annualSavings = Math.max(0, monthlySavings * 12);

    // Compound renter portfolio
    renterPortfolio = (renterPortfolio + annualSavings) * (1 + equityCagr);
    currentRent = Math.round(currentRent * (1 + rentEscalation));
  }

  const finalRenterPortfolioRounded = Math.round(renterPortfolio);
  const netAdvantageRenting = finalRenterPortfolioRounded - finalPropertyValue;
  const winner =
    netAdvantageRenting > 0 ? "Renting & Investing the Difference" : "Buying Property";

  const insight =
    netAdvantageRenting > 0
      ? `Renting and investing the down payment + EMI spread in 12% equity index generates ₹${(netAdvantageRenting / 100000).toFixed(1)} Lakhs more net worth than purchasing.`
      : `Buying real estate outpaces renting in this scenario due to low rental yields and property appreciation.`;

  return {
    propertyPriceInr: price,
    downPaymentInr: downPayment,
    monthlyHomeLoanEmiInr: emi,
    initialMonthlyRentInr: initialRent,
    monthlyOutflowDifferenceInr: Math.max(0, emi - initialRent),
    totalPaidBuyingOver20YrsInr: totalPaidBuying,
    totalPaidRentingOver20YrsInr: Math.round(totalPaidRenting),
    finalPropertyValueAt20YrsInr: finalPropertyValue,
    finalRenterInvestmentPortfolioInr: finalRenterPortfolioRounded,
    netWorthAdvantageRentingInr: netAdvantageRenting,
    winner,
    financialInsight: insight,
  };
}

