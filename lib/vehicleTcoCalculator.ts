export interface VehicleTcoConfig {
  exShowroomPriceInr: number; // e.g. ₹12,00,000
  fuelType?: "petrol" | "diesel" | "ev";
  annualDistanceKm?: number; // e.g. 12,000 km/yr
  tenureYears?: number; // default 5 years
  loanFinanced?: boolean;
  loanDownPaymentInr?: number;
  loanInterestRatePct?: number; // e.g. 9.0%
}

export interface VehicleTcoReport {
  onRoadPriceInr: number;
  rtoRoadTaxInr: number;
  year1InsuranceInr: number;
  totalFiveYearDepreciationLossInr: number;
  projectedResaleValueInr: number;
  fiveYearFuelOrChargingCostInr: number;
  fiveYearInsuranceRenewalsInr: number;
  fiveYearMaintenanceAndTyresInr: number;
  totalLoanInterestPaidInr: number;
  totalCostOfOwnershipInr: number; // Depreciation + Fuel + Insurance + Maintenance + Interest
  trueMonthlyOwnershipCostInr: number;
  trueAllInclusiveCostPerKmInr: number;
}

/**
 * Calculates Comprehensive 5-Year Vehicle Total Cost of Ownership (TCO) & Depreciation.
 */
export function calculateVehicleTco(config: VehicleTcoConfig): VehicleTcoReport {
  const price = Math.max(100000, config.exShowroomPriceInr);
  const fuel = config.fuelType || "petrol";
  const annualKm = Math.max(1000, config.annualDistanceKm || 12000);
  const tenure = Math.max(1, config.tenureYears || 5);
  const totalKm = annualKm * tenure;

  // On-road additions in India:
  // RTO Road Tax: ~10% (petrol/diesel) or ~5% (EV subsidy/incentive)
  const rtoTaxRate = fuel === "ev" ? 0.05 : 0.10;
  const rtoTax = Math.round(price * rtoTaxRate);
  // Comprehensive Insurance Year 1 (~3.5% of ex-showroom)
  const y1Insurance = Math.round(price * 0.035);
  const onRoadPrice = price + rtoTax + y1Insurance;

  // 5-Year Actuarial Depreciation (50% residual value after 5 years)
  const resaleValue = Math.round(price * 0.50);
  const depreciationLoss = onRoadPrice - resaleValue;

  // Fuel / Charging:
  // Petrol: ₹7.5/km, Diesel: ₹6.5/km, EV: ₹1.2/km
  let fuelRatePerKm = 7.5;
  if (fuel === "diesel") fuelRatePerKm = 6.5;
  else if (fuel === "ev") fuelRatePerKm = 1.2;
  const fiveYearFuelCost = Math.round(totalKm * fuelRatePerKm);

  // Insurance renewals for remaining 4 years (with NCB discount)
  // Average ~2.2% of declining IDV per year
  const insuranceRenewals = Math.round(price * 0.022 * (tenure - 1));

  // Maintenance & tyres:
  // Periodic service ~₹10,000/yr + 1 set of 4 tyres at 45,000 km (~₹22,000)
  const tyreSetsNeeded = Math.floor(totalKm / 45000);
  const maintenanceCost = Math.round(tenure * 11000 + tyreSetsNeeded * 22000);

  // Loan interest (if financed):
  let loanInterestTotal = 0;
  if (config.loanFinanced) {
    const downPayment = config.loanDownPaymentInr ?? Math.round(onRoadPrice * 0.20);
    const principal = Math.max(0, onRoadPrice - downPayment);
    const rate = (config.loanInterestRatePct || 9.0) / 100 / 12;
    const months = tenure * 12;
    if (principal > 0 && rate > 0) {
      const emi = (principal * rate * Math.pow(1 + rate, months)) / (Math.pow(1 + rate, months) - 1);
      loanInterestTotal = Math.round(emi * months - principal);
    }
  }

  const totalTco = depreciationLoss + fiveYearFuelCost + insuranceRenewals + maintenanceCost + loanInterestTotal;
  const monthlyCost = Math.round(totalTco / (tenure * 12));
  const costPerKm = totalKm > 0 ? Number((totalTco / totalKm).toFixed(2)) : 0;

  return {
    onRoadPriceInr: onRoadPrice,
    rtoRoadTaxInr: rtoTax,
    year1InsuranceInr: y1Insurance,
    totalFiveYearDepreciationLossInr: depreciationLoss,
    projectedResaleValueInr: resaleValue,
    fiveYearFuelOrChargingCostInr: fiveYearFuelCost,
    fiveYearInsuranceRenewalsInr: insuranceRenewals,
    fiveYearMaintenanceAndTyresInr: maintenanceCost,
    totalLoanInterestPaidInr: loanInterestTotal,
    totalCostOfOwnershipInr: totalTco,
    trueMonthlyOwnershipCostInr: monthlyCost,
    trueAllInclusiveCostPerKmInr: costPerKm,
  };
}

