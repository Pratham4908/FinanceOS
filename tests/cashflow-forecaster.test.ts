import {
  computeCashflowForecast,
  CashFlowForecast,
} from "../lib/cashflowForecaster";

describe("Feature 26: Cash Flow Velocity Predictor & Month-End Balance Forecaster", () => {
  it("projects surplus runway for healthy liquidity", () => {
    const forecast: CashFlowForecast = computeCashflowForecast({
      currentCash: 100000,
      monthlyExpensesSoFar: 20000,
      dayOfMonth: 15,
      daysInMonth: 30,
      upcomingScheduledBills: 10000,
      minimumReserve: 15000,
    });

    expect(forecast.daysRemaining).toBe(15);
    expect(forecast.averageDailyBurn).toBe(Math.round(20000 / 15));
    expect(forecast.projectedMonthEndBalance).toBeGreaterThan(0);
    expect(forecast.safeToSpendDaily).toBeGreaterThan(0);
    expect(forecast.trajectory).toBe("surplus");
    expect(forecast.projectionPoints.length).toBe(16); // Day 15 to Day 30
  });

  it("detects deficit risk when burn rate outpaces available liquidity", () => {
    const forecast = computeCashflowForecast({
      currentCash: 12000,
      monthlyExpensesSoFar: 45000,
      dayOfMonth: 10,
      daysInMonth: 30,
      upcomingScheduledBills: 15000, // bills alone exceed current cash
      minimumReserve: 5000,
    });

    expect(forecast.trajectory).toBe("deficit_risk");
    expect(forecast.projectedMonthEndBalance).toBeLessThan(0);
    expect(forecast.statusMessage).toContain("Deficit Alert");
  });

  it("calculates daily safe to spend allowance protecting emergency reserve", () => {
    const forecast = computeCashflowForecast({
      currentCash: 50000,
      monthlyExpensesSoFar: 15000,
      dayOfMonth: 20,
      daysInMonth: 30,
      upcomingScheduledBills: 5000,
      minimumReserve: 15000,
    });

    // Available: 50000 - 5000 - 15000 = 30000
    // Days left: 10
    // Safe to spend: 30000 / 10 = 3000
    expect(forecast.safeToSpendDaily).toBe(3000);
  });
});

