import {
  splitBillEqually,
  calculateBillSplit,
  validateCategorySplits,
  buildCategorySplitTransactions,
  generateShareableSettlementText,
  BillParticipant,
} from "../lib/billSplitter";
import { Transaction } from "../lib/types";

describe("Bill splitter calculations and share text", () => {
  it("splits bill equally among participants and distributes remainder accurately", () => {
    const rawParticipants: Array<Omit<BillParticipant, "amount">> = [
      { id: "p1", name: "Alex", isPaid: true },
      { id: "p2", name: "Priya", isPaid: false },
      { id: "p3", name: "Rahul", isPaid: false },
    ];

    const result = splitBillEqually("Cafe Coffee Day", 1000, rawParticipants);
    expect(result.participants.length).toBe(3);

    // Sum of participants amount must equal exactly 1000
    const sum = result.participants.reduce((acc, p) => acc + p.amount, 0);
    expect(Math.round(sum)).toBe(1000);

    expect(result.settledAmount).toBe(result.participants[0].amount);
    expect(result.isFullySettled).toBe(false);
  });

  it("generates a shareable breakdown without inventing payment details", () => {
    const summary = splitBillEqually("Pizza Party", 1500, [
      { id: "p1", name: "You", isPaid: true },
      { id: "p2", name: "Sam", isPaid: false },
    ]);

    const text = generateShareableSettlementText(
      "Pizza Party",
      1500,
      summary.participants
    );

    expect(text).toContain("Pizza Party");
    expect(text).toContain("1,500");
    expect(text).toContain("Sam");
    expect(text).not.toContain("upi://pay?");
    expect(text).not.toContain("@upi");
  });

  it("handles a zero, invalid, or negative amount without NaN shares", () => {
    for (const amount of [0, Number.NaN, -50]) {
      const result = splitBillEqually("Invalid amount", amount, [
        { id: "host", name: "You", isPaid: true },
        { id: "guest", name: "Guest", isPaid: false },
      ]);

      expect(result.totalAmount).toBe(0);
      expect(result.participants.every((participant) => participant.amount === 0)).toBe(true);
      expect(result.participants.every((participant) => participant.percentage === 0)).toBe(true);
      expect(JSON.stringify(result)).not.toContain("NaN");
    }
  });

  it("keeps cents balanced when the amount cannot divide evenly", () => {
    const result = splitBillEqually("Cafe", 10.01, [
      { id: "host", name: "You", isPaid: true },
      { id: "guest-1", name: "Guest 1", isPaid: false },
      { id: "guest-2", name: "Guest 2", isPaid: false },
    ]);

    expect(result.participants.reduce((sum, participant) => sum + participant.amount, 0)).toBe(10.01);
  });

  it("supports custom exact participant splits and detects unallocated remainders", () => {
    const balanced = calculateBillSplit("Dinner", 1200, "exact", [
      { id: "host", name: "You", isPaid: true, amount: 750 },
      { id: "friend", name: "Asha", isPaid: false, amount: 450 },
    ]);
    expect(balanced.isBalanced).toBe(true);
    expect(balanced.unallocatedAmount).toBe(0);
    expect(balanced.settledAmount).toBe(750);
    expect(balanced.remainingAmount).toBe(450);

    const unbalanced = calculateBillSplit("Dinner", 1200, "exact", [
      { id: "host", name: "You", isPaid: true, amount: 700 },
      { id: "friend", name: "Asha", isPaid: false, amount: 400 },
    ]);
    expect(unbalanced.isBalanced).toBe(false);
    expect(unbalanced.unallocatedAmount).toBe(100);
  });

  it("validates and constructs category split transactions with exact total preservation", () => {
    const parentTx: Transaction = {
      id: "tx-parent-1",
      accountId: "acc-1",
      amount: 2450,
      type: "expense",
      category: "Shopping",
      merchant: "Supermart",
      paymentMethod: "UPI",
      date: "2026-11-28T10:00:00.000Z",
      source: "manual",
    };

    const mismatch = validateCategorySplits(2450, [
      { id: "c1", category: "Groceries", amount: 1500 },
      { id: "c2", category: "Food", amount: 500 },
    ]);
    expect(mismatch.valid).toBe(false);
    expect(mismatch.remaining).toBe(450);

    const tooFew = validateCategorySplits(2450, [
      { id: "c1", category: "Groceries", amount: 2450 },
    ]);
    expect(tooFew.valid).toBe(false);

    let seq = 0;
    const plan = buildCategorySplitTransactions(
      parentTx,
      [
        { id: "c1", category: "Groceries", amount: 1650.5, note: "Staples" },
        { id: "c2", category: "Food", amount: 799.5, note: "Bakery" },
      ],
      () => `tx-child-${++seq}`
    );

    expect(plan.updatedParentPatch.amount).toBe(1650.5);
    expect(plan.updatedParentPatch.category).toBe("Groceries");
    expect(plan.updatedParentPatch.tags).toContain("#split");
    expect(plan.childTransactions).toHaveLength(1);
    expect(plan.childTransactions[0]).toMatchObject({
      id: "tx-child-1",
      accountId: "acc-1",
      amount: 799.5,
      category: "Food",
      type: "expense",
      date: parentTx.date,
    });
    expect(plan.childTransactions[0].externalId).toContain("split:tx-parent-1:");
    const sum = (plan.updatedParentPatch.amount || 0) + plan.childTransactions.reduce((s, t) => s + t.amount, 0);
    expect(sum).toBe(parentTx.amount);
  });
});

