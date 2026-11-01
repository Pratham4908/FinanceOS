import { calculateSection194iaMilestones } from "../lib/section194iaMilestoneTds";

describe("Section 194-IA 1% Milestone TDS on Property Purchase (Feature 197)", () => {
  it("should not deduct TDS if total property value is below ₹50 Lakhs", () => {
    const res = calculateSection194iaMilestones({
      totalAgreedConsideration: 4500000,
      sellerHasPan: true,
      milestones: [
        { milestoneName: "Booking", installmentAmount: 500000, paymentDueDate: "2024-05-10", isAdvanceOrBooking: true },
        { milestoneName: "Plinth", installmentAmount: 1000000, paymentDueDate: "2024-08-15", isAdvanceOrBooking: false },
      ],
    });
    expect(res.isSection194iaApplicable).toBe(false);
    expect(res.tdsRate).toBe(0);
    expect(res.totalTdsAcrossMilestones).toBe(0);
    expect(res.milestoneBreakdown[0].tdsDeductible).toBe(0);
  });

  it("should deduct 1% TDS on every milestone when total deal >= ₹50 Lakhs", () => {
    const res = calculateSection194iaMilestones({
      totalAgreedConsideration: 8000000,
      sellerHasPan: true,
      milestones: [
        { milestoneName: "Booking Advance (10%)", installmentAmount: 800000, paymentDueDate: "2024-01-15", isAdvanceOrBooking: true },
        { milestoneName: "First Slab (20%)", installmentAmount: 1600000, paymentDueDate: "2024-04-10", isAdvanceOrBooking: false },
        { milestoneName: "Possession (20%)", installmentAmount: 1600000, paymentDueDate: "2024-12-05", isAdvanceOrBooking: false },
      ],
    });
    expect(res.isSection194iaApplicable).toBe(true);
    expect(res.tdsRate).toBe(1);
    expect(res.milestoneBreakdown[0].tdsDeductible).toBe(8000);
    expect(res.milestoneBreakdown[0].netPayableToBuilder).toBe(792000);
    expect(res.milestoneBreakdown[1].tdsDeductible).toBe(16000);
    expect(res.milestoneBreakdown[1].netPayableToBuilder).toBe(1584000);
    expect(res.totalTdsAcrossMilestones).toBe(40000);
  });

  it("should enforce penal 20% TDS under Section 206AA if seller lacks PAN", () => {
    const res = calculateSection194iaMilestones({
      totalAgreedConsideration: 6000000,
      sellerHasPan: false,
      milestones: [
        { milestoneName: "Booking Token", installmentAmount: 1000000, paymentDueDate: "2024-03-01", isAdvanceOrBooking: true },
      ],
    });
    expect(res.isSection194iaApplicable).toBe(true);
    expect(res.tdsRate).toBe(20);
    expect(res.milestoneBreakdown[0].tdsDeductible).toBe(200000);
    expect(res.milestoneBreakdown[0].netPayableToBuilder).toBe(800000);
  });
});
