export interface FuelAndTollInput {
  monthlyFuelSpendInr: number; // e.g. ₹6,000
  monthlyFastagTollInr: number; // e.g. ₹2,200
  cardFuelSurchargeWaiverPct?: number; // standard 1% waiver
  monthlyFuelWaiverCapInr?: number; // typically ₹250 to ₹500 cap per statement cycle
  minimumFuelTxForWaiverInr?: number; // typically ₹400 min spend
  maximumFuelTxForWaiverInr?: number; // typically ₹4,000 or ₹5,000 max spend
  averageTxAmountInr?: number; // e.g. ₹2,000
}

export interface FuelAndTollReport {
  monthlyFuelSpendInr: number;
  monthlyFastagTollInr: number;
  annualFuelSpendInr: number;
  annualTollSpendInr: number;
  monthlyFuelSurchargeSavedInr: number; // 1% waiver
  monthlyGstSavedOnSurchargeInr: number; // 18% GST on 1% surcharge
  annualFuelSurchargeWaiverTotalInr: number;
  isTxWithinWaiverRange: boolean;
  tollOptimizingAdvice: string;
}

/**
 * Tracks FASTag Toll Expenses and Credit Card 1% Fuel Surcharge Waiver Arbitrage.
 */
export function calculateFuelAndTollWaivers(input: FuelAndTollInput): FuelAndTollReport {
  const fuel = Math.max(0, input.monthlyFuelSpendInr);
  const toll = Math.max(0, input.monthlyFastagTollInr);
  const waiverCap = input.monthlyFuelWaiverCapInr ?? 400;
  const avgTx = input.averageTxAmountInr ?? 2000;
  const minTx = input.minimumFuelTxForWaiverInr ?? 400;
  const maxTx = input.maximumFuelTxForWaiverInr ?? 4000;

  const isTxWithinRange = avgTx >= minTx && avgTx <= maxTx;

  // 1% surcharge waiver
  const rawWaiver = isTxWithinRange ? Math.round(fuel * 0.01) : 0;
  const monthlyWaiver = Math.min(waiverCap, rawWaiver);
  const gstSaved = Math.round(monthlyWaiver * 0.18);
  const annualTotalWaiver = (monthlyWaiver + gstSaved) * 12;

  return {
    monthlyFuelSpendInr: fuel,
    monthlyFastagTollInr: toll,
    annualFuelSpendInr: fuel * 12,
    annualTollSpendInr: toll * 12,
    monthlyFuelSurchargeSavedInr: monthlyWaiver,
    monthlyGstSavedOnSurchargeInr: gstSaved,
    annualFuelSurchargeWaiverTotalInr: annualTotalWaiver,
    isTxWithinWaiverRange: isTxWithinRange,
    tollOptimizingAdvice:
      toll > 1500
        ? "Frequent expressway commuter: Consider purchasing an NHAI Monthly Local Pass for ₹330/month to save up to 70% on local toll plazas."
        : "FASTag toll spending is within standard periodic commute parameters.",
  };
}

