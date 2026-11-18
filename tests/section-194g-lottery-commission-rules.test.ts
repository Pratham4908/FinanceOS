import {
  evaluateSection194gLotteryTds,
  SEC_194G_STATUTORY_THRESHOLD,
  SEC_194G_OLD_RATE,
  SEC_194G_BUDGET_2024_NEW_RATE,
} from "../lib/section194gLotteryCommissionRules";

describe("Feature 314: Section 194G Commission on Lottery Tickets TDS Rules", () => {
  it("should apply Budget 2024 reduced rate of 2% for commission on or after Oct 1, 2024", () => {
    const res = evaluateSection194gLotteryTds({
      agentName: "Kerala Lottery Distributors",
      commissionAmountToCredit: 50000,
      priorCommissionPaidInFy: 0,
      paymentDateIso: "2024-10-15", // Post Oct 1, 2024
      isPrizeWinningOfTicketHolder: false,
      hasValidAgentPan: true,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.applicableTdsRatePercent).toBe(2.0); // 2%
    expect(res.tdsAmount).toBe(1000); // 2% of 50,000
    expect(res.netPayableToAgent).toBe(49000);
    expect(res.statutoryProvisions.some((p) => p.includes("Budget 2024 Amendment"))).toBe(true);
  });

  it("should apply 5% rate for commission prior to Oct 1, 2024", () => {
    const res = evaluateSection194gLotteryTds({
      agentName: "Goa Lottery Stockist",
      commissionAmountToCredit: 40000,
      priorCommissionPaidInFy: 0,
      paymentDateIso: "2024-06-15", // Pre Oct 1, 2024
      isPrizeWinningOfTicketHolder: false,
      hasValidAgentPan: true,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.applicableTdsRatePercent).toBe(5.0);
    expect(res.tdsAmount).toBe(2000); // 5% of 40,000
    expect(res.netPayableToAgent).toBe(38000);
  });

  it("should exempt commission within ₹15,000 annual threshold", () => {
    const res = evaluateSection194gLotteryTds({
      agentName: "City Ticket Vendor",
      commissionAmountToCredit: 12000,
      priorCommissionPaidInFy: 0,
      paymentDateIso: "2024-11-01",
      isPrizeWinningOfTicketHolder: false,
      hasValidAgentPan: true,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.tdsAmount).toBe(0);
    expect(res.netPayableToAgent).toBe(12000);
  });

  it("should divert lottery ticket winnings to Section 194B", () => {
    const res = evaluateSection194gLotteryTds({
      agentName: "Winner Individual",
      commissionAmountToCredit: 1000000,
      priorCommissionPaidInFy: 0,
      paymentDateIso: "2024-11-01",
      isPrizeWinningOfTicketHolder: true, // Ticket winning
      hasValidAgentPan: true,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.isDivertedToSection194B).toBe(true);
    expect(res.statutoryProvisions.some((p) => p.includes("Section 194B"))).toBe(true);
  });
});

