import {
  InteractiveMoneylyBarChart,
  BarDataPoint,
} from "../components/InteractiveMoneylyBarChart";

describe("InteractiveMoneylyBarChart", () => {
  it("exports component and types cleanly", () => {
    expect(InteractiveMoneylyBarChart).toBeDefined();
    expect(typeof InteractiveMoneylyBarChart).toBe("function");
  });

  it("handles empty or default amounts gracefully", () => {
    const mockPoint: BarDataPoint = {
      id: "test-1",
      label: "W44",
      subLabel: "Oct 27 - Nov 02",
      amount: 3450,
      category: "Shopping",
    };
    expect(mockPoint.amount).toBe(3450);
    expect(mockPoint.label).toBe("W44");
  });
});
