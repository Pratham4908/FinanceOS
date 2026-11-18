import { answerFinancialQuery, FinancialContext } from "../lib/copilotAssistant";

const emptyContext: FinancialContext = {
  cashBalance: 0,
  monthlyIncome: 0,
  monthlyExpenses: 0,
  foodSpend: 0,
  shoppingSpend: 0,
  largestExpense: { merchant: "", amount: 0 },
  savingsRate: 0,
  wellnessScore: 0,
  accountsCount: 0,
  monthlyIncomeCount: 0,
  monthlyExpenseCount: 0,
};

describe("local money assistant", () => {
  it("does not invent balances or transactions when the ledger is empty", () => {
    expect(answerFinancialQuery("Can I afford 15000?", emptyContext).text).toContain("no account balance is available");
    expect(answerFinancialQuery("How much spent on food?", emptyContext).text).toContain("No Food-category expenses");
    expect(answerFinancialQuery("What is my largest expense?", emptyContext).text).toContain("No expense transactions");
    expect(answerFinancialQuery("What is my savings rate?", emptyContext).text).toContain("savings rate is not available");
  });

  it("uses supplied ledger totals without presenting them as an external bank connection", () => {
    const context = {
      ...emptyContext,
      accountsCount: 2,
      cashBalance: 60_000,
      monthlyIncome: 40_000,
      monthlyExpenses: 20_000,
      monthlyIncomeCount: 1,
      monthlyExpenseCount: 2,
      savingsRate: 50,
      foodSpend: 5_000,
      largestExpense: { merchant: "Rent", amount: 12_000 },
    };

    expect(answerFinancialQuery("How much spent on food?", context).text).toContain("₹5,000");
    expect(answerFinancialQuery("What is my largest expense?", context).text).toContain("Rent");
    expect(answerFinancialQuery("What is my savings rate?", context).text).toContain("50.0%");
  });
});
