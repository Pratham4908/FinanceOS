import { beforeEach, describe, expect, it } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { addCustomCategory } from "../lib/categories";
import { resetCachedSecureLedgerKeyForTests } from "../lib/secureLedgerStorage";
import { useFinanceStore } from "../lib/store";
import {
  applyClarificationToDraft,
  parseVoiceTranscript,
} from "../lib/voiceParser";
import {
  confirmDeleteVoiceTransaction,
  executeVoiceCommand,
  parseVoiceCommand,
} from "../lib/voiceCommands";

describe("FinanceOS 2.0 Multilingual Voice Transaction Engine", () => {
  const fixedNow = new Date("2026-10-20T14:00:00.000Z");

  beforeEach(async () => {
    await AsyncStorage.clear();
    resetCachedSecureLedgerKeyForTests();
    useFinanceStore.setState({
      accounts: [
        {
          id: "acc-hdfc",
          name: "HDFC Savings **4821",
          institution: "HDFC Bank",
          type: "bank",
          balance: 25000,
          connected: false,
        },
        {
          id: "acc-cash",
          name: "Cash Wallet",
          institution: "Cash",
          type: "cash",
          balance: 3000,
          connected: false,
        },
      ],
      transactions: [],
    });
  });

  it("parses English spoken expense accurately", () => {
    const res = parseVoiceTranscript("I spent 30 rupees on idli.", { now: fixedNow });
    expect(res.items).toHaveLength(1);
    const item = res.items[0];
    expect(item.type).toBe("expense");
    expect(item.amount).toBe(30);
    expect(item.category).toBe("Food");
    expect(item.subcategory).toBe("Restaurant");
    expect(item.source).toBe("voice");
    expect(item.requiresConfirmation).toBe(true);
    expect(item.clarificationNeeded).toBe(false);
  });

  it("parses Hinglish food, petrol, and multi-item coffee+snacks accurately", () => {
    const biryani = parseVoiceTranscript("Aaj maine 60 rupaye ka veg biryani khaya.", { now: fixedNow });
    expect(biryani.detectedLanguage).toBe("hinglish");
    expect(biryani.items[0].amount).toBe(60);
    expect(biryani.items[0].category).toBe("Food");
    expect(biryani.items[0].type).toBe("expense");

    const petrol = parseVoiceTranscript("Petrol ke liye 150 rupees diye.", { now: fixedNow });
    expect(petrol.items[0].amount).toBe(150);
    expect(petrol.items[0].category).toBe("Transport");
    expect(petrol.items[0].subcategory).toBe("Fuel");

    const singleMultiWord = parseVoiceTranscript("Coffee aur snacks pe 120 kharch kiye.", { now: fixedNow });
    expect(singleMultiWord.items).toHaveLength(1);
    expect(singleMultiWord.items[0].amount).toBe(120);
    expect(singleMultiWord.items[0].category).toBe("Food");
  });

  it("parses yesterday Hinglish recharge with correct past date and category", () => {
    const res = parseVoiceTranscript("Kal 200 rupaye ka recharge kiya tha.", { now: fixedNow });
    expect(res.items[0].amount).toBe(200);
    expect(res.items[0].category).toBe("Bills");
    expect(res.items[0].subcategory).toBe("Mobile Recharge");
    const parsedDay = new Date(res.items[0].date).toISOString().slice(0, 10);
    expect(parsedDay).toBe("2026-10-19");
  });

  it("parses received income sentence from family", () => {
    const res = parseVoiceTranscript("Received 500 rupees from my father.", { now: fixedNow });
    expect(res.items[0].type).toBe("income");
    expect(res.items[0].amount).toBe(500);
    expect(res.items[0].category).toBe("Family & Gifts");
    expect(res.items[0].merchant?.toLowerCase()).toContain("father");
  });

  it("parses Devanagari Hindi and Marathi sentences accurately", () => {
    const hindi = parseVoiceTranscript("आज मैंने १२० रुपये की सब्ज़ी खरीदी", { now: fixedNow });
    expect(hindi.detectedLanguage).toBe("hi");
    expect(hindi.items[0].amount).toBe(120);
    expect(hindi.items[0].category).toBe("Food");
    expect(hindi.items[0].subcategory).toBe("Groceries");

    const marathi = parseVoiceTranscript("मी आज ४० रुपये चहा आणि वडापाव वर खर्च केले.", { now: fixedNow });
    expect(marathi.detectedLanguage).toBe("mr");
    expect(marathi.items[0].amount).toBe(40);
    expect(marathi.items[0].category).toBe("Food");
  });

  it("splits multi-transaction sentences when each clause carries its own amount", () => {
    const res = parseVoiceTranscript("20 rupaye ka chai aur 50 ka samosa", { now: fixedNow });
    expect(res.items).toHaveLength(2);
    expect(res.items[0].amount).toBe(20);
    expect(res.items[0].subcategory).toBe("Tea & Coffee");
    expect(res.items[1].amount).toBe(50);
    expect(res.items[1].subcategory).toBe("Snacks");
  });

  it("requests clarification when description or category is missing and resolves cleanly upon answer", () => {
    const res = parseVoiceTranscript("I spent 250.", { now: fixedNow });
    expect(res.needsClarification).toBe(true);
    expect(res.clarificationPrompt?.toLowerCase()).toContain("250");
    expect(res.items[0].clarificationNeeded).toBe(true);

    const updated = applyClarificationToDraft(res.items[0], "Auto rickshaw via cash", {
      accounts: useFinanceStore.getState().accounts,
    });
    expect(updated.clarificationNeeded).toBe(false);
    expect(updated.amount).toBe(250);
    expect(updated.category).toBe("Transport");
    expect(updated.paymentMethod).toBe("Cash");
    expect(updated.matchedAccountId).toBe("acc-cash");
  });

  it("supports custom categories for voice auto-classification", async () => {
    const custom = await addCustomCategory({
      name: "Pet Care",
      kind: "expense",
      keywords: ["vet", "kibble", "dog food"],
    });
    const res = parseVoiceTranscript("Spent 800 rupees on dog food at vet.", {
      customCategories: custom,
      now: fixedNow,
    });
    expect(res.items[0].category).toBe("Pet Care");
  });

  it("executes voice edit, payment switch, query, and confirmation-gated delete commands", () => {
    useFinanceStore.setState({
      transactions: [
        {
          id: "v-1",
          accountId: "acc-cash",
          amount: 50,
          type: "expense",
          category: "Food",
          merchant: "Chai",
          paymentMethod: "Cash",
          date: new Date().toISOString(),
          source: "voice",
        },
      ],
    });

    const editAmt = parseVoiceCommand("Change last amount to 80");
    expect(editAmt?.type).toBe("edit_last_amount");
    const amtResult = executeVoiceCommand(editAmt!);
    expect(amtResult.executed).toBe(true);
    expect(useFinanceStore.getState().transactions[0].amount).toBe(80);

    const switchPay = parseVoiceCommand("Make it UPI");
    expect(switchPay?.type).toBe("edit_last_payment_method");
    executeVoiceCommand(switchPay!);
    expect(useFinanceStore.getState().transactions[0].paymentMethod).toBe("UPI");

    const queryToday = parseVoiceCommand("Show today's expenses");
    expect(queryToday?.type).toBe("query_today_expenses");
    const queryResult = executeVoiceCommand(queryToday!);
    expect(queryResult.message).toContain("80");

    const delCmd = parseVoiceCommand("Delete my last entry");
    expect(delCmd?.type).toBe("delete_last_voice");
    const delGate = executeVoiceCommand(delCmd!);
    expect(delGate.executed).toBe(false);
    expect(delGate.requiresConfirmation).toBe(true);
    // Must not delete until confirmed!
    expect(useFinanceStore.getState().transactions).toHaveLength(1);

    expect(confirmDeleteVoiceTransaction("v-1")).toBe(true);
    expect(useFinanceStore.getState().transactions).toHaveLength(0);
  });

  it("parses noun credit and deposit voice transcripts as income without misclassifying credit card spend, and formats refund/transfer queries accurately", () => {
    const nounCredit = parseVoiceTranscript("25 rs credit", { now: fixedNow });
    expect(nounCredit.items).toHaveLength(1);
    expect(nounCredit.items[0].amount).toBe(25);
    expect(nounCredit.items[0].type).toBe("income");

    const deposit = parseVoiceTranscript("25 rupees deposited", { now: fixedNow });
    expect(deposit.items).toHaveLength(1);
    expect(deposit.items[0].amount).toBe(25);
    expect(deposit.items[0].type).toBe("income");

    const creditCardSpend = parseVoiceTranscript("25 rupees paid by credit card", { now: fixedNow });
    expect(creditCardSpend.items).toHaveLength(1);
    expect(creditCardSpend.items[0].amount).toBe(25);
    expect(creditCardSpend.items[0].type).toBe("expense");

    useFinanceStore.setState({
      transactions: [
        {
          id: "r-25",
          accountId: "acc-bank",
          amount: 25,
          type: "refund",
          category: "Refund",
          merchant: "Flipkart",
          date: new Date().toISOString(),
          source: "voice",
        },
      ],
    });
    const lastCmd = parseVoiceCommand("What was my last transaction");
    expect(lastCmd?.type).toBe("query_last_transaction");
    const lastResult = executeVoiceCommand(lastCmd!);
    expect(lastResult.executed).toBe(true);
    expect(lastResult.message).toContain("+₹25");
  });
});
