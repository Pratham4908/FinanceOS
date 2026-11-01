import { calculateVehicleTco } from "../lib/vehicleTcoCalculator";

describe("Feature 69: Vehicle Depreciation & 5-Year Total Cost of Ownership (TCO)", () => {
  it("calculates 5-year TCO on ₹12 Lakh petrol car with true monthly ownership drain", () => {
    const report = calculateVehicleTco({
      exShowroomPriceInr: 1200000,
      fuelType: "petrol",
      annualDistanceKm: 12000,
      loanFinanced: false,
    });

    expect(report.onRoadPriceInr).toBe(1362000); // 12L + 10% RTO + 3.5% insurance
    expect(report.projectedResaleValueInr).toBe(600000); // 50%
    expect(report.totalFiveYearDepreciationLossInr).toBe(762000); // 13.62L - 6L
    expect(report.fiveYearFuelOrChargingCostInr).toBe(450000); // 60k km * 7.5
    expect(report.totalCostOfOwnershipInr).toBeGreaterThan(1300000);
    expect(report.trueMonthlyOwnershipCostInr).toBeGreaterThan(20000); // >₹20k/mo true drain!
    expect(report.trueAllInclusiveCostPerKmInr).toBeGreaterThan(20.0);
  });

  it("proves EV significantly cuts 5-year fuel running and road tax cost", () => {
    const petrol = calculateVehicleTco({ exShowroomPriceInr: 1500000, fuelType: "petrol" });
    const ev = calculateVehicleTco({ exShowroomPriceInr: 1500000, fuelType: "ev" });

    expect(ev.rtoRoadTaxInr).toBeLessThan(petrol.rtoRoadTaxInr);
    expect(ev.fiveYearFuelOrChargingCostInr).toBeLessThan(petrol.fiveYearFuelOrChargingCostInr * 0.25);
    expect(ev.totalCostOfOwnershipInr).toBeLessThan(petrol.totalCostOfOwnershipInr);
  });
});

