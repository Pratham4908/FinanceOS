import {
  splitBillEqually,
  generateUpiDeepLink,
  generateShareableSettlementText,
  BillParticipant,
} from "../lib/billSplitter";

describe("Feature 27: Smart Bill Splitter & Equalizer with UPI Deep-Links", () => {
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

  it("generates valid standard UPI payment deep-links", () => {
    const link = generateUpiDeepLink({
      upiId: "prathamesh@okhdfcbank",
      payeeName: "Prathamesh",
      amount: 450.5,
      note: "Dinner Share",
    });

    expect(link).toContain("upi://pay?");
    expect(link).toContain("pa=prathamesh@okhdfcbank");
    expect(link).toContain("pn=Prathamesh");
    expect(link).toContain("am=450.50");
    expect(link).toContain("cu=INR");
    expect(link).toContain("tn=Dinner%20Share");
  });

  it("generates formatted WhatsApp shareable settlement summary", () => {
    const summary = splitBillEqually("Pizza Party", 1500, [
      { id: "p1", name: "You", isPaid: true },
      { id: "p2", name: "Sam", isPaid: false },
    ]);

    const text = generateShareableSettlementText(
      "Pizza Party",
      1500,
      "host@upi",
      "Host",
      summary.participants
    );

    expect(text).toContain("Pizza Party");
    expect(text).toContain("1,500");
    expect(text).toContain("Sam");
    expect(text).toContain("upi://pay?");
  });
});

