import { formatINR, toLocalDateKey } from "./finance";
import { getTransactionDisplaySign } from "./transactionFilters";
import { detectVoiceCategory } from "./categories";
import { normalizeSpeechNumerals } from "./voiceParser";
import { useFinanceStore } from "./store";
import { ParsedVoiceCommand } from "./voiceTypes";

/**
 * Recognizes conversational voice commands in English, Hindi, Hinglish, and Marathi.
 */
export function parseVoiceCommand(transcript: string): ParsedVoiceCommand | null {
  const normalized = normalizeSpeechNumerals(transcript || "").trim();
  const lower = normalized.toLowerCase();
  if (!lower) return null;

  // 1. Delete / Undo last voice transaction (explicit confirmation required)
  if (
    /\b(?:delete|remove|undo|cancel|hatao|hatado|mita|cancel karo|कैंसल|हटाओ)\b/i.test(lower) &&
    /\b(?:last|previous|recent|pichla|aakhri|entry|transaction|expense|voice|आखिरी|शेवटचा)\b/i.test(lower)
  ) {
    return {
      type: "delete_last_voice",
      requiresConfirmation: true,
      rawText: transcript,
    };
  }

  // 2. Edit last amount ("Change last amount to 80", "Last amount 80 karo")
  const amountEditMatch = lower.match(
    /(?:change|update|edit|set|make|badlo|karo|करो)?\s*(?:the\s+)?(?:last|previous|my)?\s*(?:amount|entry|transaction|price|value|rakam|रकम)?\s*(?:to|as|is|=)?\s*(?:rs\.?|inr|₹)?\s*(\d+(?:\.\d{1,2})?)\s*(?:rs\.?|rupees?|rupaye|karo|करो)?[.!?।]*$/i
  );
  if (
    amountEditMatch?.[1] &&
    /\b(?:change|update|edit|set|badlo|karo|correct|last amount)\b/i.test(lower) &&
    /\b(?:last|previous|pichla|aakhri|amount|entry|isko|it|करो|बदलो)\b/i.test(lower)
  ) {
    const amount = Number(amountEditMatch[1]);
    if (Number.isFinite(amount) && amount > 0) {
      return {
        type: "edit_last_amount",
        amount,
        rawText: transcript,
      };
    }
  }

  // 3. Switch payment method ("Make it UPI", "Switch last entry to cash", "Isko UPI se karo")
  if (
    /\b(?:make|switch|change|set|convert|update|karo|बदलो|करो)\b/i.test(lower) &&
    /\b(?:it|last|previous|entry|transaction|payment|isko|usko)\b/i.test(lower)
  ) {
    let paymentMethod: string | undefined;
    if (/\b(?:upi|gpay|google pay|phonepe|paytm|bhim)\b/i.test(lower)) paymentMethod = "UPI";
    else if (/\b(?:cash|nakad|रोख|नकद)\b/i.test(lower)) paymentMethod = "Cash";
    else if (/\b(?:credit card)\b/i.test(lower)) paymentMethod = "Credit Card";
    else if (/\b(?:debit card|card)\b/i.test(lower)) paymentMethod = "Card";
    else if (/\b(?:bank transfer|net banking|neft|imps)\b/i.test(lower)) paymentMethod = "Bank Transfer";

    if (paymentMethod) {
      return {
        type: "edit_last_payment_method",
        paymentMethod,
        rawText: transcript,
      };
    }
  }

  // 4. Category update ("Change category to Transport", "Change last entry category to Food.")
  if (/\b(?:change|switch|set|update|make|badlo|karo|बदलो|करो)\b/i.test(lower)) {
    const categoryMatch = normalized.match(/\bcategory\s+(?:to|as)?\s*([A-Za-z&\s]{2,30})[.!?।]*$/i);
    if (categoryMatch?.[1]) {
      const cat = detectVoiceCategory(categoryMatch[1].trim(), "expense");
      return {
        type: "edit_last_category",
        category: cat.category !== "Miscellaneous" ? cat.category : categoryMatch[1].trim(),
        rawText: transcript,
      };
    }
  }

  // 5. Query today's expenses ("Show today's expenses", "Aaj kitna kharch hua")
  if (
    /\b(?:show|tell|what|how much|kitna|kiti|कितना|किती)\b/i.test(lower) &&
    /\b(?:today|today's|aaj|आज|आजचा)\b/i.test(lower) &&
    /\b(?:expense|expenses|spent|spend|kharch|kharcha|खर्च)\b/i.test(lower)
  ) {
    return {
      type: "query_today_expenses",
      rawText: transcript,
    };
  }

  // 6. Show last transaction
  if (/\b(?:show|repeat|what was)\s+(?:my\s+)?(?:last|previous)\s+(?:transaction|entry|expense)\b/i.test(lower)) {
    return {
      type: "query_last_transaction",
      rawText: transcript,
    };
  }

  return null;
}

export type VoiceCommandExecutionResult = {
  executed: boolean;
  requiresConfirmation?: boolean;
  pendingTransactionId?: string;
  title: string;
  message: string;
  updatedTransactionId?: string;
};

function transactionTimestamp(t: { date: string; updatedAt?: string }): number {
  const d = new Date(t.date).getTime();
  return Number.isFinite(d) ? d : 0;
}

function findLatestVoiceOrRecentTransaction(preferVoiceOnly = false) {
  const { transactions } = useFinanceStore.getState();
  if (!transactions.length) return null;
  const sorted = transactions
    .map((tx, idx) => ({ tx, idx, ts: transactionTimestamp(tx) }))
    .sort((a, b) => {
      if (b.ts !== a.ts) return b.ts - a.ts;
      return a.idx - b.idx;
    });

  if (preferVoiceOnly) {
    return sorted.find((entry) => entry.tx.source === "voice")?.tx ?? sorted[0]?.tx ?? null;
  }

  return sorted[0]?.tx ?? null;
}

export function executeVoiceCommand(command: ParsedVoiceCommand): VoiceCommandExecutionResult {
  const store = useFinanceStore.getState();

  if (command.type === "query_today_expenses") {
    const todayPrefix = toLocalDateKey(new Date());
    const todayExpenses = store.transactions.filter(
      (t) => (t.type === "expense" || t.type === "fee") && toLocalDateKey(t.date) === todayPrefix
    );
    const total = todayExpenses.reduce((sum, t) => sum + t.amount, 0);
    return {
      executed: true,
      title: "Today's Expenses",
      message: todayExpenses.length === 0
        ? "You have no expenses recorded today yet."
        : `You spent ${formatINR(total)} across ${todayExpenses.length} expense${todayExpenses.length === 1 ? "" : "s"} today.`,
    };
  }

  const target = findLatestVoiceOrRecentTransaction(command.type === "delete_last_voice");
  if (!target) {
    return {
      executed: false,
      title: "No Recent Transaction",
      message: "Record a transaction first before editing or undoing it.",
    };
  }

  if (command.type === "query_last_transaction") {
    const sign = getTransactionDisplaySign(target);
    return {
      executed: true,
      title: "Last Recorded Entry",
      message: `${sign.prefix}${formatINR(target.amount)} · ${target.merchant || target.category} (${target.category})`,
    };
  }

  if (command.type === "edit_last_amount" && command.amount !== undefined) {
    store.updateTransaction(target.id, { amount: command.amount });
    return {
      executed: true,
      updatedTransactionId: target.id,
      title: "Amount Updated",
      message: `Updated ${target.merchant || target.category} from ${formatINR(target.amount)} to ${formatINR(command.amount)}.`,
    };
  }

  if (command.type === "edit_last_payment_method" && command.paymentMethod) {
    const matchedAccount =
      command.paymentMethod === "Cash"
        ? store.accounts.find((a) => a.type === "cash")
        : command.paymentMethod === "Credit Card"
          ? store.accounts.find((a) => a.type === "credit_card")
          : undefined;
    store.updateTransaction(target.id, {
      paymentMethod: command.paymentMethod,
      ...(matchedAccount ? { accountId: matchedAccount.id } : {}),
    });
    return {
      executed: true,
      updatedTransactionId: target.id,
      title: "Payment Method Updated",
      message: `Switched "${target.merchant || target.category}" to ${command.paymentMethod}.`,
    };
  }

  if (command.type === "edit_last_category" && command.category) {
    store.updateTransaction(target.id, { category: command.category });
    return {
      executed: true,
      updatedTransactionId: target.id,
      title: "Category Updated",
      message: `Changed "${target.merchant || target.category}" category to ${command.category}.`,
    };
  }

  if (command.type === "delete_last_voice") {
    // Explicit confirmation rule: return confirmation prompt instead of silently deleting!
    return {
      executed: false,
      requiresConfirmation: true,
      pendingTransactionId: target.id,
      title: "Confirm Delete Last Entry",
      message: `Remove ${target.merchant || target.category} (${formatINR(target.amount)})?`,
    };
  }

  return {
    executed: false,
    title: "Command Not Applied",
    message: "Try saying \"Change last amount to 80\" or \"Make it UPI\".",
  };
}

export function confirmDeleteVoiceTransaction(transactionId: string): boolean {
  const exists = useFinanceStore.getState().transactions.some((t) => t.id === transactionId);
  if (!exists) return false;
  useFinanceStore.getState().deleteTransaction(transactionId);
  return true;
}
