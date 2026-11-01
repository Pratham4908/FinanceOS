import { calculateFuelArbitrage } from "../lib/fuelCostArbitrage";

describe("Feature 58: Fuel Expense & EV vs Petrol Running Cost Arbitrage", () => {
  it("calculates 35 km daily commute with massive EV running cost savings", () => {
    const report = calculateFuelArbitrage({
      dailyKm: 35,
    });

    expect(report.annualDistanceKm).toBe(12775);
    expect(report.petrolCostPerKmInr).toBeGreaterThan(7.0); // ~₹7.36/km
    expect(report.evCostPerKmInr).toBeLessThan(1.5); // ~₹1.13/km
    expect(report.savingsPercentage).toBeGreaterThan(80); // ~85% cheaper per km!
    expect(report.annualFuelSavingsInr).toBeGreaterThan(70000);
    expect(report.annualCo2SavedKg).toBeGreaterThan(2000);
    expect(report.evPaybackPeriodYears).toBeLessThan(4.5);
  });

  it("handles low mileage daily commute cleanly", () => {
    const report = calculateFuelArbitrage({
      dailyKm: 10,
    });

    expect(report.annualDistanceKm).toBe(3650);
    expect(report.monthlyDistanceKm).toBe(304);
    expect(report.monthlyFuelSavingsInr).toBeGreaterThan(1500);
  });
});

