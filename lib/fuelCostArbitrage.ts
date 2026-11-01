export interface CommuteConfig {
  dailyKm: number; // e.g. 35 km
  petrolPricePerLiter?: number; // e.g. ₹103
  iceMileageKmPerLiter?: number; // e.g. 14 km/L
  evElectricityCostPerKwh?: number; // e.g. ₹8.5 / kWh
  evEfficiencyKmPerKwh?: number; // e.g. 7.5 km / kWh (typical for Nexon EV / Punch EV)
  evPricePremiumInr?: number; // extra cost of EV e.g. ₹2,50,000
}

export interface FuelArbitrageReport {
  annualDistanceKm: number;
  monthlyDistanceKm: number;
  petrolMonthlyCostInr: number;
  petrolAnnualCostInr: number;
  petrolCostPerKmInr: number;
  evMonthlyCostInr: number;
  evAnnualCostInr: number;
  evCostPerKmInr: number;
  annualFuelSavingsInr: number;
  monthlyFuelSavingsInr: number;
  savingsPercentage: number;
  evPaybackPeriodYears: number; // break-even tenure
  annualCo2SavedKg: number; // ~2.31 kg CO2 per liter petrol
}

export const DEFAULT_PETROL_PRICE = 103;
export const DEFAULT_ICE_MILEAGE = 14;
export const DEFAULT_EV_ELECTRICITY_COST = 8.5;
export const DEFAULT_EV_EFFICIENCY = 7.5;

export function calculateFuelArbitrage(config: CommuteConfig): FuelArbitrageReport {
  const dailyKm = Math.max(1, config.dailyKm);
  const annualDistanceKm = Math.round(dailyKm * 365);
  const monthlyDistanceKm = Math.round(annualDistanceKm / 12);

  const petrolPrice = config.petrolPricePerLiter || DEFAULT_PETROL_PRICE;
  const iceMileage = config.iceMileageKmPerLiter || DEFAULT_ICE_MILEAGE;
  const evElectricity = config.evElectricityCostPerKwh || DEFAULT_EV_ELECTRICITY_COST;
  const evEfficiency = config.evEfficiencyKmPerKwh || DEFAULT_EV_EFFICIENCY;
  const evPremium = config.evPricePremiumInr || 250000;

  // Running costs per km
  const petrolCostPerKm = petrolPrice / iceMileage;
  const evCostPerKm = evElectricity / evEfficiency;

  const petrolAnnualCost = Math.round(annualDistanceKm * petrolCostPerKm);
  const petrolMonthlyCost = Math.round(petrolAnnualCost / 12);

  const evAnnualCost = Math.round(annualDistanceKm * evCostPerKm);
  const evMonthlyCost = Math.round(evAnnualCost / 12);

  const annualSavings = Math.max(0, petrolAnnualCost - evAnnualCost);
  const monthlySavings = Math.round(annualSavings / 12);
  const savingsPct = petrolAnnualCost > 0 ? Number(((annualSavings / petrolAnnualCost) * 100).toFixed(0)) : 0;

  const paybackPeriodYears = annualSavings > 0 ? Number((evPremium / annualSavings).toFixed(1)) : 99;

  // Petrol liters burned = annualDistance / iceMileage
  const litersPetrolBurned = annualDistanceKm / iceMileage;
  const annualCo2SavedKg = Math.round(litersPetrolBurned * 2.31);

  return {
    annualDistanceKm,
    monthlyDistanceKm,
    petrolMonthlyCostInr: petrolMonthlyCost,
    petrolAnnualCostInr: petrolAnnualCost,
    petrolCostPerKmInr: Number(petrolCostPerKm.toFixed(2)),
    evMonthlyCostInr: evMonthlyCost,
    evAnnualCostInr: evAnnualCost,
    evCostPerKmInr: Number(evCostPerKm.toFixed(2)),
    annualFuelSavingsInr: annualSavings,
    monthlyFuelSavingsInr: monthlySavings,
    savingsPercentage: savingsPct,
    evPaybackPeriodYears: paybackPeriodYears,
    annualCo2SavedKg,
  };
}

