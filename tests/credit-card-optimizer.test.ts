import {
  calculateCardRunway,
  evaluateBestCardToSwipe,
  DEFAULT_CREDIT_CARDS,
} from "../lib/creditCardOptimizer";

describe("Feature 37: Credit Card Grace Period & Billing Cycle Optimizer", () => {
  it("calculates runway days based on distance to next statement plus grace days", () => {
    const card = DEFAULT_CREDIT_CARDS[0]; // statementDay: 1, grace: 20
    // If today is day 2 (just after statement date), days to next statement is 29 days + 20 grace = 49 days!
    const runway = calculateCardRunway(card, 2);
    expect(runway.interestFreeDaysRemaining).toBe(49);
    expect(runway.recommendationTag).toContain("MAXIMUM RUNWAY");
  });

  it("identifies best card to swipe today dynamically", () => {
    // Current day is 13 (just after Amazon Pay ICICI statement day 12)
    const result = evaluateBestCardToSwipe(DEFAULT_CREDIT_CARDS, 13);

    expect(result.bestCard.card.id).toBe("card-2"); // Amazon Pay ICICI
    expect(result.bestCard.interestFreeDaysRemaining).toBe(49);
    expect(result.bestCard.isBestPickToday).toBe(true);
    expect(result.advice).toContain("Amazon Pay ICICI");
  });
});

