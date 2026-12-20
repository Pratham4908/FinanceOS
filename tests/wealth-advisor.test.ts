import fs from "node:fs";
import path from "node:path";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { useFinanceStore } from "../lib/store";
import {
  DEFAULT_ADVISOR_MODEL,
  getAdvisorConfig,
  wipeLegacyAdvisorConfig,
} from "../lib/advisorConfig";
import {
  askWealthAdvisor,
  buildMinimizedFinancialContext,
  computeLocalSmartIntelligence,
  generateExecutiveFinancialReport,
  getActiveAdvisorStatus,
  INVESTMENT_INFORMATIONAL_DISCLAIMER,
  parseVoiceTranscriptSmart,
  scanReceiptSmart,
  searchTransactionsNaturalLanguage,
} from "../lib/advisorService";

describe("FinanceOS Wealth Advisor & Smart Intelligence", () => {
  const originalEnv = { ...process.env };
  const originalFetch = globalThis.fetch;

  const now = new Date();
  const thisMonthIso = (day: number) =>
    new Date(now.getFullYear(), now.getMonth(), Math.min(day, now.getDate()), 12, 0, 0).toISOString();
  const lastMonthIso = (day: number) =>
    new Date(now.getFullYear(), now.getMonth() - 1, day, 12, 0, 0).toISOString();

  beforeEach(async () => {
    await AsyncStorage.clear();
    delete process.env.EXPO_PUBLIC_AI_API_KEY;
    delete process.env.EXPO_PUBLIC_AI_PROJECT_NUMBER;
    delete process.env.EXPO_PUBLIC_AI_PROJECT_NAME;
    delete process.env.AI_API_KEY;
    delete process.env.AI_PROJECT_NUMBER;
    delete process.env.AI_PROJECT_NAME;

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

  afterEach(() => {
    process.env = { ...originalEnv };
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("minimizes sensitive PII before assembling financial context", () => {
    const context = buildMinimizedFinancialContext(useFinanceStore.getState());
    const serialized = JSON.stringify(context);
    expect(serialized).not.toContain("HDFC Savings **4821");
    expect(context.liquidCash).toBe(50000);
    expect(context.investmentDisclaimer).toBe(INVESTMENT_INFORMATIONAL_DISCLAIMER);
  });

  it("answers Wealth Advisor queries accurately on-device using verified ledger figures", async () => {
    const state = useFinanceStore.getState();

    const where = await askWealthAdvisor("Where did my money go this month?", state);
    expect(where.provider).toBe("on_device");
    expect(where.message.text).toContain("19,100");

    const biggestCat = await askWealthAdvisor("What is my biggest expense category?", state);
    expect(biggestCat.message.text).toContain("Rent");
    expect(biggestCat.message.text).toContain("12,000");

    const weekly = await askWealthAdvisor("How much did I save this week?", state);
    expect(weekly.message.text).toContain("7 days");

    const reduce = await askWealthAdvisor("Which expenses can I reduce?", state);
    expect(reduce.message.text).toContain("Food");

    const food = await askWealthAdvisor("How much did I spend on food?", state);
    expect(food.message.text).toContain("7,100");

    const recurring = await askWealthAdvisor("What are my upcoming recurring expenses?", state);
    expect(recurring.message.text).toContain("Netflix");

    const avail = await askWealthAdvisor("How much money is available?", state);
    expect(avail.message.text).toContain("50,000");

    const portfolio = await askWealthAdvisor("How is my investment portfolio performing?", state);
    expect(portfolio.message.text).toContain("25,000");
    expect(portfolio.message.text.toLowerCase()).toContain("informational only");

    const compare = await askWealthAdvisor("Compare this month with last month.", state);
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

  it("routes configured API key and project headers cleanly with automatic 503 failover and multi-turn memory", async () => {
    process.env.EXPO_PUBLIC_AI_API_KEY = "AQ.MockAuthKeyForUnitTestValidation0001";
    process.env.EXPO_PUBLIC_AI_PROJECT_NUMBER = "482813883720";
    process.env.EXPO_PUBLIC_AI_PROJECT_NAME = "projects/482813883720";

    const cfg = getAdvisorConfig();
    expect(cfg.apiKey).toBe("AQ.MockAuthKeyForUnitTestValidation0001");
    expect(cfg.projectNumber).toBe("482813883720");
    expect(cfg.projectName).toBe("projects/482813883720");
    expect(cfg.preferredModel).toBe(DEFAULT_ADVISOR_MODEL);

    const status = getActiveAdvisorStatus();
    expect(status.configured).toBe(true);
    expect(status.source).toBe("direct_key");

    const fetchMock = jest.fn<typeof fetch>();
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    // Simulate 503 on first model -> automatic retry on next model succeeds
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ error: { code: 503 } }), { status: 503 })
    );
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          id: "inter_turn_1",
          steps: [
            {
              type: "model_output",
              content: [
                {
                  type: "text",
                  text: JSON.stringify({
                    summary: "Your month outflow is ₹19,100 across Food and Rent.",
                    metrics: [{ label: "Outflow", value: "₹19,100", color: "rose" }],
                    recommendations: ["Cap dining alerts at ₹5,000."],
                    followUps: ["Compare with last month"],
                    disclaimer: INVESTMENT_INFORMATIONAL_DISCLAIMER,
                  }),
                },
              ],
            },
          ],
        }),
        { status: 200 }
      )
    );

    const state = useFinanceStore.getState();
    const turn1 = await askWealthAdvisor("Summarize spending", state);
    expect(turn1.provider).toBe("live");
    expect(turn1.source).toBe("direct_key");
    expect(turn1.interactionId).toBe("inter_turn_1");
    expect(turn1.message.sender).toBe("advisor");
    expect(turn1.message.text).toContain("₹19,100");

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [, firstInit] = fetchMock.mock.calls[1];
    expect((firstInit?.headers as Record<string, string>)["x-goog-api-key"]).toBe(
      "AQ.MockAuthKeyForUnitTestValidation0001"
    );
    expect((firstInit?.headers as Record<string, string>)["x-goog-user-project"]).toBe(
      "482813883720"
    );

    // Multi-turn continuation preserves previous_interaction_id
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          id: "inter_turn_2",
          output_text: JSON.stringify({
            summary: "Excluding Rent, spending drops to ₹7,100.",
            metrics: [],
            recommendations: [],
            followUps: [],
          }),
        }),
        { status: 200 }
      )
    );

    const turn2 = await askWealthAdvisor("Exclude Rent", state, {
      previousInteractionId: turn1.interactionId ?? undefined,
    });
    expect(turn2.provider).toBe("live");
    const lastBody = JSON.parse(String(fetchMock.mock.calls[2][1]?.body));
    expect(lastBody.previous_interaction_id).toBe("inter_turn_1");

    // Receipt OCR scan
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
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
        }),
        { status: 200 }
      )
    );
    const scanned = await scanReceiptSmart("ZmFrZS1pbWFnZS1ieXRlcw==", "image/png");
    expect(scanned?.merchant).toBe("Blue Bottle Coffee");
    expect(scanned?.amount).toBe(420);
    expect(scanned?.suggestedTags).toEqual(["#coffee", "#dining"]);

    // Executive report & voice parsing
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          id: "inter_report_1",
          output_text: JSON.stringify({
            title: "December Executive Brief",
            highlights: ["Income ₹1,00,000 vs Expense ₹19,100."],
            risks: ["Food exceeded budget."],
            nextActions: ["Set dining limit."],
            disclaimer: INVESTMENT_INFORMATIONAL_DISCLAIMER,
          }),
        }),
        { status: 200 }
      )
    );
    const brief = await generateExecutiveFinancialReport(state, "December 2026");
    expect(brief.provider).toBe("live");
    expect(brief.highlights[0]).toContain("1,00,000");

    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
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
        }),
        { status: 200 }
      )
    );
    const parsedVoice = await parseVoiceTranscriptSmart("120 rupaye chai aur samosa pe kharch", {
      accounts: state.accounts,
    });
    expect(parsedVoice.provider).toBe("live");
    expect(parsedVoice.items[0].amount).toBe(120);

    await wipeLegacyAdvisorConfig();
  });

  it("removes legacy Settings Gemini UI, Supabase gemini-copilot proxy, and Money Coach labels", () => {
    const settingsSrc = fs.readFileSync(path.join(process.cwd(), "app/settings.tsx"), "utf8");
    expect(settingsSrc).not.toContain("Google Gemini AI Integration");
    expect(settingsSrc).not.toContain("Supabase Edge Proxy");

    const layoutSrc = fs.readFileSync(path.join(process.cwd(), "app/(tabs)/_layout.tsx"), "utf8");
    expect(layoutSrc).not.toContain("Money Coach");
    expect(layoutSrc).toContain("Wealth Advisor");

    expect(
      fs.existsSync(path.join(process.cwd(), "supabase/functions/gemini-copilot/index.ts"))
    ).toBe(false);
    expect(fs.existsSync(path.join(process.cwd(), "lib/geminiConfig.ts"))).toBe(false);
    expect(fs.existsSync(path.join(process.cwd(), "lib/geminiService.ts"))).toBe(false);
  });
});
