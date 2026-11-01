import {
  answerFinancialQuery,
  FinancialContext,
} from "../lib/copilotAssistant";

describe("Feature 29: AI Financial Copilot Chat & Voice Assistant Drawer", () => {
  const mockContext: FinancialContext = {
    cashBalance: 80000,
    monthlyIncome: 100000,
    monthlyExpenses: 40000,
    foodSpend: 9500,
    shoppingSpend: 6200,
    largestExpense: { merchant: "Landlord Rent", amount: 25000 },
    savingsRate: 30,
    wellnessScore: 88,
  };

  it("evaluates purchase affordability with emergency buffer protection", () => {
    // Affording ₹20,000 when cash is 80,000 -> Yes
    const replyAfford = answerFinancialQuery("Can I afford a ₹20,000 watch?", mockContext);
    expect(replyAfford.text).toContain("Yes, you can afford");
    expect(replyAfford.text).toContain("20,000");

    // Affording ₹95,000 when cash is 80,000 -> Caution
    const replyOver = answerFinancialQuery("Can I afford a ₹95,000 laptop?", mockContext);
    expect(replyOver.text).toContain("Caution recommended");
  });

  it("answers category spending inquiries with percentage and daily burn", () => {
    const foodReply = answerFinancialQuery("How much spent on Food & Dining?", mockContext);
    expect(foodReply.text).toContain("Food & Dining Outflow");
    expect(foodReply.text).toContain("9,500");
    expect(foodReply.suggestedAction?.actionKey).toBe("filter_food");
  });

  it("identifies single largest monthly commitment", () => {
    const largestReply = answerFinancialQuery("What is my largest expense?", mockContext);
    expect(largestReply.text).toContain("Landlord Rent");
    expect(largestReply.text).toContain("25,000");
  });

  it("provides automated SIP capital allocation breakdown", () => {
    const sipReply = answerFinancialQuery("Recommend my SIP allocation", mockContext);
    expect(sipReply.text).toContain("Nifty 50 Index Fund");
    expect(sipReply.text).toContain("15,000"); // 15% of 100,000
    expect(sipReply.suggestedAction?.actionKey).toBe("automate_sip");
  });
});

