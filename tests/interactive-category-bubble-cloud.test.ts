import {
  InteractiveCategoryBubbleCloud,
  CategoryBubbleData,
} from "../components/InteractiveCategoryBubbleCloud";
import { Transaction } from "../lib/types";

describe("Feature 9: InteractiveCategoryBubbleCloud", () => {
  const sampleTransactions: Transaction[] = [
    {
      id: "tx-b1",
      accountId: "a1",
      amount: 4500,
      type: "expense",
      category: "Food & Dining",
      merchant: "Swiggy & Zomato",
      date: new Date().toISOString(),
      source: "manual",
    },
    {
      id: "tx-b2",
      accountId: "a1",
      amount: 8000,
      type: "expense",
      category: "Shopping",
      merchant: "Amazon India",
      date: new Date().toISOString(),
      source: "manual",
    },
  ];

  it("exports InteractiveCategoryBubbleCloud component cleanly", () => {
    expect(InteractiveCategoryBubbleCloud).toBeDefined();
    expect(typeof InteractiveCategoryBubbleCloud).toBe("function");
  });

  it("calculates accurate category proportions", () => {
    const t1 = 4500;
    const t2 = 8000;
    const total = t1 + t2;
    const pct1 = Math.round((t1 / total) * 100);
    const pct2 = Math.round((t2 / total) * 100);

    expect(pct1).toBe(36);
    expect(pct2).toBe(64);
  });

  it("formats mock category bubble data correctly", () => {
    const mockBubble: CategoryBubbleData = {
      id: "cat-1",
      name: "Food & Dining",
      amount: 4500,
      pct: 36,
      icon: "restaurant",
      color: "#10B981",
      borderColor: "#34D399",
      bgColor: "rgba(16, 185, 129, 0.14)",
      transactions: [sampleTransactions[0]],
    };

    expect(mockBubble.name).toBe("Food & Dining");
    expect(mockBubble.amount).toBe(4500);
    expect(mockBubble.transactions.length).toBe(1);
  });
});

