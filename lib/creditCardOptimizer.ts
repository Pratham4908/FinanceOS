export interface CreditCardCycleItem {
  id: string;
  cardName: string;
  bank: string;
  last4: string;
  statementDay: number; // 1 to 31
  graceDaysAfterStatement: number; // typically 20 days (total 50 days)
  creditLimit: number;
  currentBalance: number;
  accentColor: string;
}

export interface CardRunwayEvaluation {
  card: CreditCardCycleItem;
  interestFreeDaysRemaining: number;
  dueDateStr: string;
  daysUntilNextStatement: number;
  isBestPickToday: boolean;
  recommendationTag: string;
}

export const DEFAULT_CREDIT_CARDS: CreditCardCycleItem[] = [
  {
    id: "card-1",
    cardName: "HDFC Millennia",
    bank: "HDFC Bank",
    last4: "4082",
    statementDay: 1, // Cycle generated on the 1st
    graceDaysAfterStatement: 20,
    creditLimit: 250000,
    currentBalance: 18500,
    accentColor: "#0284C7",
  },
  {
    id: "card-2",
    cardName: "Amazon Pay ICICI",
    bank: "ICICI Bank",
    last4: "9130",
    statementDay: 12, // Cycle generated on the 12th
    graceDaysAfterStatement: 20,
    creditLimit: 300000,
    currentBalance: 12400,
    accentColor: "#F59E0B",
  },
  {
    id: "card-3",
    cardName: "SBI Cashback",
    bank: "State Bank of India",
    last4: "7721",
    statementDay: 22, // Cycle generated on the 22nd
    graceDaysAfterStatement: 20,
    creditLimit: 175000,
    currentBalance: 8900,
    accentColor: "#10B981",
  },
];

export function calculateCardRunway(
  card: CreditCardCycleItem,
  currentDay: number = new Date().getDate()
): CardRunwayEvaluation {
  // If today is just past the statement day, maximum grace period applies!
  let daysUntilNextStatement = 0;
  if (currentDay <= card.statementDay) {
    daysUntilNextStatement = card.statementDay - currentDay;
  } else {
    daysUntilNextStatement = 30 - currentDay + card.statementDay;
  }

  // Total interest-free days = days until next statement + grace days after statement
  const interestFreeDaysRemaining = daysUntilNextStatement + card.graceDaysAfterStatement;

  const now = new Date();
  const nextDueDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + interestFreeDaysRemaining);
  const dueDateStr = nextDueDate.toLocaleDateString("en-IN", { day: "numeric", month: "short" });

  let recommendationTag = `${interestFreeDaysRemaining} Days Runway`;
  if (interestFreeDaysRemaining >= 45) {
    recommendationTag = "🌟 MAXIMUM RUNWAY";
  } else if (interestFreeDaysRemaining <= 25) {
    recommendationTag = "⚠️ Statement Nearing";
  }

  return {
    card,
    interestFreeDaysRemaining,
    dueDateStr,
    daysUntilNextStatement,
    isBestPickToday: false, // will be assigned in comparator
    recommendationTag,
  };
}

export function evaluateBestCardToSwipe(
  cards: CreditCardCycleItem[] = DEFAULT_CREDIT_CARDS,
  currentDay: number = new Date().getDate()
): {
  evaluations: CardRunwayEvaluation[];
  bestCard: CardRunwayEvaluation;
  advice: string;
} {
  const evaluations = cards.map((c) => calculateCardRunway(c, currentDay));

  // Sort descending by interest-free runway
  evaluations.sort((a, b) => b.interestFreeDaysRemaining - a.interestFreeDaysRemaining);

  if (evaluations.length > 0) {
    evaluations[0].isBestPickToday = true;
  }

  const best = evaluations[0];
  const advice = `Swipe your **${best.card.cardName}** today for **${best.interestFreeDaysRemaining} interest-free days** (Bill due on ${best.dueDateStr})!`;

  return {
    evaluations,
    bestCard: best,
    advice,
  };
}

