import fs from "node:fs";
import path from "node:path";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { useFinanceStore } from "../lib/store";
import {
  clearPersonalGeminiApiKey,
  DEFAULT_GEMINI_MODEL,
  getGeminiConfig,
  setPersonalGeminiApiKey,
  setPreferredGeminiModel,
} from "../lib/geminiConfig";
import {
  askGeminiFinancialCopilot,
  buildMinimizedFinancialContext,
  computeLocalSmartIntelligence,
  generateFinancialReportWithGemini,
  getActiveGeminiStatus,
  INVESTMENT_INFORMATIONAL_DISCLAIMER,
  parseVoiceTranscriptWithGemini,
  scanReceiptWithGemini,
  searchTransactionsNaturalLanguage,
} from "../lib/geminiService";

const mockInteractionsCreate = jest.fn<(...args: any[]) => Promise<any>>();

jest.mock("@google/genai", () => ({
  GoogleGenAI: jest.fn().mockImplementation(() => ({
    interactions: {
      create: mockInteractionsCreate,
    },
  })),
}));

describe("FinanceOS 2.0 Secure Gemini Copilot & AI Intelligence", () => {
  const now = new Date();
  const thisMonthIso = (day: number) =>
    new Date(now.getFullYear(), now.getMonth(), Math.min(day, now.getDate()), 12, 0, 0).toISOString();
  const lastMonthIso = (day: number) =>
    new Date(now.getFullYear(), now.getMonth() - 1, day, 12, 0, 0).toISOString();

  beforeEach(async () => {
    await AsyncStorage.clear();
    mockInteractionsCreate.mockReset();
    useFinanceStore.setState({
      accounts: [
        {
          id: "acc-1",
          name: "HDFC Savings **4821",
          institution: "HDFC Bank",
          type: "bank",
          balance: 45000,
          connected: false,
        },
        {
          id: "acc-2",
          name: "Cash",
          institution: "Wallet",
          type: "cash",
          balance: 5000,
          connected: false,
        },
      ],
      transactions: [
        {
          id: "inc-this",
          accountId: "acc-1",
          amount: 100000,
          type: "income",
          category: "Salary",
          merchant: "ACME Corp",
          date: thisMonthIso(1),
          source: "sync",
        },
        {
          id: "exp-food-1",
          accountId: "acc-1",
          amount: 650,
          type: "expense",
          category: "Food",
          merchant: "Swiggy",
          paymentMethod: "UPI",
          date: thisMonthIso(now.getDate()),
          source: "sync",
        },
        {
          id: "exp-food-2",
          accountId: "acc-1",
          amount: 450,
          type: "expense",
          category: "Food",
          merchant: "Zomato",
          paymentMethod: "UPI",
          date: thisMonthIso(now.getDate()),
          source: "voice",
        },
        {
          id: "exp-food-3",
          accountId: "acc-1",
          amount: 500,
          type: "expense",
          category: "Food",
          merchant: "FreshMart",
          paymentMethod: "UPI",
          date: thisMonthIso(now.getDate()),
          source: "manual",
        },
        {
          id: "exp-spike",
          accountId: "acc-1",
          amount: 5500,
          type: "expense",
          category: "Food",
          merchant: "Fine Dining Gala",
          paymentMethod: "Card",
          date: thisMonthIso(now.getDate()),
          source: "manual",
        },
        {
          id: "exp-rent-this",
          accountId: "acc-1",
          amount: 12000,
          type: "expense",
          category: "Rent",
          merchant: "Prestige Landlord",
          paymentMethod: "NEFT",
          date: thisMonthIso(2),
          source: "manual",
        },
        {
          id: "exp-rent-last",
          accountId: "acc-1",
          amount: 12000,
          type: "expense",
          category: "Rent",
          merchant: "Prestige Landlord",
          paymentMethod: "NEFT",
          date: lastMonthIso(2),
          source: "manual",
        },
        {
          id: "exp-food-last",
          accountId: "acc-1",
          amount: 2000,
          type: "expense",
          category: "Food",
          merchant: "Swiggy",
          paymentMethod: "UPI",
          date: lastMonthIso(10),
          source: "sync",
        },
      ],
      recurring: [
        {
          id: "rec-1",
          name: "Netflix",
          accountId: "acc-1",
          amount: 649,
          type: "expense",
          category: "Subscriptions",
          frequency: "monthly",
          nextRun: new Date(now.getTime() + 3 * 86400_000).toISOString().slice(0, 10),
          active: true,
        },
      ],
      holdings: [
        {
          id: "hold-1",
          symbol: "NIFTYBEES",
          name: "Nippon Nifty BeES",
          assetClass: "etf",
          quantity: 100,
          averageCost: 220,
          currentPrice: 250,
          currency: "INR",
        },
      ],
      budgets: [{ id: "b-food", category: "Food", monthlyLimit: 5000, rollover: false }],
      goals: [],
      fixedDeposits: [],
      liabilities: [],
      assets: [],
    });
  });

  it("minimizes sensitive PII before AI context assembly", () => {
    const context = buildMinimizedFinancialContext(useFinanceStore.getState());
    const serialized = JSON.stringify(context);
    expect(serialized).not.toContain("HDFC Savings **4821");
    expect(context.liquidCash).toBe(50000);
    expect(context.investmentDisclaimer).toBe(INVESTMENT_INFORMATIONAL_DISCLAIMER);
  });

  it("answers all core Financial Copilot questions accurately using verified FinanceOS figures", async () => {
    const state = useFinanceStore.getState();

    const where = await askGeminiFinancialCopilot("Where did my money go this month?", state);
    expect(where.provider).toBe("on_device_deterministic");
    expect(where.message.text).toContain("19,100");

    const biggestCat = await askGeminiFinancialCopilot("What is my biggest expense category?", state);
    expect(biggestCat.message.text).toContain("Rent");
    expect(biggestCat.message.text).toContain("12,000");

    const weekly = await askGeminiFinancialCopilot("How much did I save this week?", state);
    expect(weekly.message.text).toContain("7 days");

    const reduce = await askGeminiFinancialCopilot("Which expenses can I reduce?", state);
    expect(reduce.message.text).toContain("Food");

    const food = await askGeminiFinancialCopilot("How much did I spend on food?", state);
    expect(food.message.text).toContain("7,100");

    const recurring = await askGeminiFinancialCopilot("What are my upcoming recurring expenses?", state);
    expect(recurring.message.text).toContain("Netflix");

    const avail = await askGeminiFinancialCopilot("How much money is available?", state);
    expect(avail.message.text).toContain("50,000");

    const portfolio = await askGeminiFinancialCopilot("How is my investment portfolio performing?", state);
    expect(portfolio.message.text).toContain("25,000");
    expect(portfolio.message.text.toLowerCase()).toContain("informational only");

    const compare = await askGeminiFinancialCopilot("Compare this month with last month.", state);
    expect(compare.message.text).toContain("19,100");
    expect(compare.message.text).toContain("14,000");
  });

  it("performs natural language transaction search cleanly", async () => {
    const state = useFinanceStore.getState();

    const swiggy = await searchTransactionsNaturalLanguage("Find Swiggy expenses last month", state, now);
    expect(swiggy.matches).toHaveLength(1);
    expect(swiggy.matches[0].amount).toBe(2000);

    const upiOver500 = await searchTransactionsNaturalLanguage("Show UPI expenses over 500 this month", state, now);
    expect(upiOver500.matches).toHaveLength(1);
    expect(upiOver500.matches[0].merchant).toBe("Swiggy");
    expect(upiOver500.matches[0].amount).toBe(650);
  });

  it("detects spending anomalies, budget overruns, and recurring payment candidates", () => {
    const intel = computeLocalSmartIntelligence(useFinanceStore.getState(), now);
    expect(intel.anomalies.some((a) => a.title.includes("Food"))).toBe(true);
    expect(intel.budgetRecommendations.some((r) => r.includes("Food exceeded"))).toBe(true);
    expect(intel.recurringCandidates.some((c) => c.merchant === "Prestige Landlord")).toBe(true);
    expect(intel.disclaimer).toBe(INVESTMENT_INFORMATIONAL_DISCLAIMER);
  });

  it("stores encrypted personal Gemini API key, routes Interactions API calls via @google/genai, and preserves multi-turn context", async () => {
    await clearPersonalGeminiApiKey();
    const initialStatus = await getActiveGeminiStatus();
    expect(initialStatus.configured).toBe(false);
    expect(initialStatus.model).toBe(DEFAULT_GEMINI_MODEL);

    await setPersonalGeminiApiKey("AIzaSyTestPersonalGeminiKeyForSuite12345");
    await setPreferredGeminiModel("gemini-4-neon");
    const cfg = await getGeminiConfig();
    expect(cfg.hasPersonalKey).toBe(true);
    expect(cfg.preferredModel).toBe("gemini-4-neon");

    mockInteractionsCreate.mockResolvedValueOnce({
      id: "inter_turn_1",
      output_text: JSON.stringify({
        summary: "Your month outflow is ₹19,100 across Food and Rent.",
        metrics: [{ label: "Outflow", value: "₹19,100", color: "rose" }],
        recommendations: ["Cap dining alerts at ₹5,000."],
        followUps: ["Compare with last month"],
        disclaimer: INVESTMENT_INFORMATIONAL_DISCLAIMER,
      }),
    });

    const state = useFinanceStore.getState();
    const turn1 = await askGeminiFinancialCopilot("Summarize spending", state);
    expect(turn1.provider).toBe("gemini_live");
    expect(turn1.source).toBe("personal_key");
    expect(turn1.interactionId).toBe("inter_turn_1");
    expect(turn1.message.text).toContain("₹19,100");
    expect(mockInteractionsCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        model: "gemini-4-neon",
        store: true,
        response_format: expect.objectContaining({
          type: "text",
          mime_type: "application/json",
        }),
      })
    );

    mockInteractionsCreate.mockResolvedValueOnce({
      id: "inter_turn_2",
      output_text: JSON.stringify({
        summary: "Excluding Rent, spending drops to ₹7,100.",
        metrics: [],
        recommendations: [],
        followUps: [],
      }),
    });

    const turn2 = await askGeminiFinancialCopilot("Exclude Rent", state, {
      previousInteractionId: turn1.interactionId ?? undefined,
    });
    expect(turn2.provider).toBe("gemini_live");
    expect(mockInteractionsCreate).toHaveBeenLastCalledWith(
      expect.objectContaining({
        previous_interaction_id: "inter_turn_1",
      })
    );

    // Multimodal receipt OCR scan
    mockInteractionsCreate.mockResolvedValueOnce({
      id: "inter_receipt_1",
      output_text: JSON.stringify({
        merchant: "Blue Bottle Coffee",
        amount: 420,
        date: "2026-12-19",
        category: "Food",
        paymentMethod: "UPI",
        itemsSummary: "2x Cold Brew & Croissant",
        suggestedTags: ["coffee", "#dining"],
        confidence: 0.94,
      }),
    });
    const scanned = await scanReceiptWithGemini("ZmFrZS1pbWFnZS1ieXRlcw==", "image/png");
    expect(scanned?.merchant).toBe("Blue Bottle Coffee");
    expect(scanned?.amount).toBe(420);
    expect(scanned?.suggestedTags).toEqual(["#coffee", "#dining"]);

    // Executive report & voice parsing
    mockInteractionsCreate.mockResolvedValueOnce({
      id: "inter_report_1",
      output_text: JSON.stringify({
        title: "December Executive Brief",
        highlights: ["Income ₹1,00,000 vs Expense ₹19,100."],
        risks: ["Food exceeded budget."],
        nextActions: ["Set dining limit."],
        disclaimer: INVESTMENT_INFORMATIONAL_DISCLAIMER,
      }),
    });
    const brief = await generateFinancialReportWithGemini(state, "December 2026");
    expect(brief.provider).toBe("gemini_live");
    expect(brief.highlights[0]).toContain("1,00,000");

    mockInteractionsCreate.mockResolvedValueOnce({
      id: "inter_voice_1",
      output_text: JSON.stringify({
        items: [
          {
            type: "expense",
            amount: 120,
            currency: "INR",
            description: "Chai & Samosa",
            category: "Food",
            merchant: "Chai Tapri",
            paymentMethod: "UPI",
            requiresConfirmation: false,
          },
        ],
      }),
    });
    const parsedVoice = await parseVoiceTranscriptWithGemini("120 rupaye chai aur samosa pe kharch", {
      accounts: state.accounts,
    });
    expect(parsedVoice.provider).toBe("gemini_live");
    expect(parsedVoice.items[0].amount).toBe(120);

    await clearPersonalGeminiApiKey();
    const afterClear = await getGeminiConfig();
    expect(afterClear.hasPersonalKey).toBe(false);
  });

  it("uses current Gemini 4 / Interactions API without deprecated models or generateContent endpoints", () => {
    const edgeSrc = fs.readFileSync(
      path.join(process.cwd(), "supabase/functions/gemini-copilot/index.ts"),
      "utf8"
    );
    const serviceSrc = fs.readFileSync(path.join(process.cwd(), "lib/geminiService.ts"), "utf8");
    for (const src of [edgeSrc, serviceSrc]) {
      expect(src).not.toMatch(/gemini-2\.5|gemini-2\.0|gemini-1\.5|:generateContent|@google\/generative-ai/);
    }
    expect(edgeSrc).toContain("/v1/interactions");
    expect(edgeSrc).toContain("gemini-4-hydrogen");
    expect(serviceSrc).toContain("@google/genai");
  });
});
