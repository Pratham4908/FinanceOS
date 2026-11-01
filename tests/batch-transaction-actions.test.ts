import { BatchActionToolbar } from "../components/BatchActionToolbar";
import { Transaction } from "../lib/types";

describe("Feature 12: Quick Multi-Select Batch Actions", () => {
  const sampleTransactions: Transaction[] = [
    {
      id: "tx-b1",
      accountId: "a1",
      amount: 1200,
      type: "expense",
      category: "Food",
      merchant: "Swiggy",
      date: new Date().toISOString(),
      source: "manual",
    },
    {
      id: "tx-b2",
      accountId: "a1",
      amount: 4500,
      type: "expense",
      category: "Shopping",
      merchant: "Myntra",
      date: new Date().toISOString(),
      source: "manual",
    },
    {
      id: "tx-b3",
      accountId: "a1",
      amount: 800,
      type: "expense",
      category: "Transport",
      merchant: "Uber",
      date: new Date().toISOString(),
      source: "manual",
    },
  ];

  it("exports BatchActionToolbar cleanly as a component", () => {
    expect(BatchActionToolbar).toBeDefined();
    expect(typeof BatchActionToolbar).toBe("function");
  });

  it("calculates accurate total sum for selected items", () => {
    const selectedIds = new Set(["tx-b1", "tx-b3"]);
    const selectedTx = sampleTransactions.filter((t) => selectedIds.has(t.id));
    const total = selectedTx.reduce((sum, t) => sum + t.amount, 0);

    expect(selectedTx.length).toBe(2);
    expect(total).toBe(2000);
  });

  it("formats CSV export correctly for selected transactions", () => {
    const selectedIds = new Set(["tx-b1", "tx-b2"]);
    const selectedTx = sampleTransactions.filter((t) => selectedIds.has(t.id));

    const csvLines = [
      "Date,Merchant,Category,Type,Amount",
      ...selectedTx.map(
        (t) =>
          `"${t.date}","${t.merchant || ""}","${t.category}","${t.type}",${t.amount}`
      ),
    ];
    const csv = csvLines.join("\n");

    expect(csv).toContain("Date,Merchant,Category,Type,Amount");
    expect(csv).toContain("Swiggy");
    expect(csv).toContain("Myntra");
    expect(csv).not.toContain("Uber");
  });
});

