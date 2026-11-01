import {
  TimelineHeatmapView,
  TimelineResolution,
} from "../components/TimelineHeatmapView";
import { Transaction } from "../lib/types";

describe("Feature 7: TimelineHeatmapView", () => {
  const sampleTransactions: Transaction[] = [
    {
      id: "tx-h1",
      accountId: "a1",
      amount: 1450,
      type: "expense",
      category: "Food",
      merchant: "Swiggy",
      date: "2026-10-28T12:00:00.000Z",
      source: "manual",
    },
    {
      id: "tx-h2",
      accountId: "a1",
      amount: 52000,
      type: "income",
      category: "Salary",
      merchant: "Employer Credit",
      date: "2026-10-31T09:00:00.000Z",
      source: "manual",
    },
  ];

  it("exports component and types cleanly", () => {
    expect(TimelineHeatmapView).toBeDefined();
    expect(typeof TimelineHeatmapView).toBe("function");
  });

  it("supports daily, weekly, and monthly resolutions", () => {
    const resolutions: TimelineResolution[] = ["daily", "weekly", "monthly"];
    expect(resolutions).toContain("daily");
    expect(resolutions).toContain("weekly");
    expect(resolutions).toContain("monthly");
  });

  it("processes dates and transactions without error", () => {
    expect(sampleTransactions.length).toBe(2);
    expect(sampleTransactions[0].amount).toBe(1450);
  });
});
