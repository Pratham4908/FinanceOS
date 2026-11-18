import {
  splitBillEqually,
  generateShareableSettlementText,
  BillParticipant,
} from "../lib/billSplitter";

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
});

