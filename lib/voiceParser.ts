import { Account, TransactionType } from "./types";
import { CustomCategory, detectVoiceCategory } from "./categories";
import { createId } from "./id";
import {
  VoiceLanguage,
  VoiceMissingField,
  VoiceParseResult,
  VoiceTransactionDraft,
} from "./voiceTypes";

const DEVANAGARI_DIGITS: Record<string, string> = {
  "०": "0",
  "१": "1",
  "२": "2",
  "३": "3",
  "४": "4",
  "५": "5",
  "६": "6",
  "७": "7",
  "८": "8",
  "९": "9",
};

const WORD_NUMBERS: Record<string, number> = {
  // English
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50,
  sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100, thousand: 1000, lakh: 100000,
  // Hindi / Hinglish
  ek: 1, do: 2, teen: 3, chaar: 4, char: 4, paanch: 5, panch: 5, chhah: 6, che: 6, saat: 7, aath: 8, nau: 9,
  das: 10, gyarah: 11, barah: 12, pandrah: 15, bees: 20, bis: 20, pachees: 25, pachchis: 25,
  tees: 30, tis: 30, chalis: 40, chaalis: 40, pachaas: 50, pachas: 50, saath: 60, sattar: 70,
  assi: 80, nabbe: 90, sau: 100, so: 100, hazaar: 1000, hajar: 1000, dedh: 150, dhai: 250,
  एक: 1, दो: 2, तीन: 3, चार: 4, पाँच: 5, पांच: 5, छह: 6, सात: 7, आठ: 8, नौ: 9, दस: 10,
  बीस: 20, पच्चीस: 25, तीस: 30, चालीस: 40, पचास: 50, साठ: 60, सत्तर: 70, अस्सी: 80, नब्बे: 90,
  सौ: 100, हजार: 1000, हज़ार: 1000, डेढ़: 150, ढाई: 250,
  // Marathi
  don: 2, saha: 6, sat: 7, ath: 8, daha: 10, vis: 20, panchvis: 25, pannas: 50, shambhar: 100, did: 150,
  दोन: 2, सहा: 6, दहा: 10, वीस: 20, पंचवीस: 25, पन्नास: 50, शंभर: 100, दीड: 150,
};

export function normalizeSpeechNumerals(text: string): string {
  let out = (text || "").replace(/[०-९]/g, (ch) => DEVANAGARI_DIGITS[ch] ?? ch);
  // Normalize comma-grouped numbers like "1,500" -> "1500" only inside numeric tokens
  out = out.replace(/(\d),(\d)/g, "$1$2");
  return out;
}

export function detectVoiceLanguage(text: string): VoiceLanguage {
  const raw = (text || "").trim();
  const hasDevanagari = /[\u0900-\u097F]/.test(raw);
  const lower = raw.toLowerCase();

  const marathiDevanagari = /(?:मी|माझ्या|खर्च\s*केले|घेतले|दिले|मिळाले|रुपये\s*ला|आहेत|चहा|भाजी|काल\s*मी|आज\s*मी|पगार|आले|वर)/u;
  const marathiRoman = /\b(?:mi|aaj\s*mi|kal\s*mi|kele|ghetle|ghetla|dile|dila|milyale|khalle|chaha|bharla|var\s*kharch|ani|rupay)\b/i;
  const hindiDevanagari = /(?:मैंने|खर्च\s*किए|किया|खाया|पिया|मिला|मिले|रुपए|रुपये\s*का|की|के\s*लिए|सब्ज़ी|सब्जी|को)/u;
  const hinglishRoman = /\b(?:maine|mein|aaj|kal|parson|rupaye|rupay|rs|ka|ke|ki|ko|se|pe|par|liya|liye|diya|diye|kharch|kiya|kiye|khaya|piya|mila|mile|bheja|aur|tha|thi)\b/i;

  if (hasDevanagari) {
    if (marathiDevanagari.test(raw) && !hindiDevanagari.test(raw)) return "mr";
    if (marathiDevanagari.test(raw)) return "mr";
    return "hi";
  }

  if (marathiRoman.test(lower)) return "mr";
  if (hinglishRoman.test(lower)) return "hinglish";
  return "en";
}

function parseWordOrDigitAmount(segment: string): { amount: number | null; matchedSpan?: string } {
  const normalized = normalizeSpeechNumerals(segment);
  const lower = normalized.toLowerCase();

  // Handle "2.5k" or "1.5k"
  const kMatch = lower.match(/\b(\d+(?:\.\d+)?)\s*k\b/);
  if (kMatch) {
    const val = Number(kMatch[1]) * 1000;
    if (Number.isFinite(val) && val > 0) return { amount: val, matchedSpan: kMatch[0] };
  }

  // Handle "150 rupaye", "Rs. 60", "₹30", "30 rupees", or standalone numeric token.
  // Prefer explicitly currency-tagged amounts over item counts like "2 coffees".
  const currencyExplicitMatches = Array.from(
    normalized.matchAll(/(?:(?:₹|rs\.?|inr)\s*(\d+(?:\.\d{1,2})?)|(\d+(?:\.\d{1,2})?)\s*(?:rupees?|rupaye|rupay|rs\.?|inr|bucks|रुपये|रुपए|रुपय)\b)/gi)
  );
  const genericDigitMatches = Array.from(
    normalized.matchAll(/\b(\d+(?:\.\d{1,2})?)\b/g)
  );
  const candidates = currencyExplicitMatches.length > 0
    ? [...currencyExplicitMatches, ...genericDigitMatches]
    : genericDigitMatches;

  for (const m of candidates) {
    const numStr = m[1] || m[2];
    if (!numStr) continue;
    const before = normalized.slice(Math.max(0, (m.index ?? 0) - 10), m.index ?? 0);
    const after = normalized.slice((m.index ?? 0) + m[0].length, (m.index ?? 0) + m[0].length + 6);
    if (/^\s*:/.test(after) || /[:*xX]\s*$/.test(before)) continue;
    if (/^(?:am|pm)\b/i.test(after.trim())) continue;
    if (/(?:a\/c|card|acct|ending|account)\s*(?:number|no\.?)?\s*$/i.test(before) && /^\d{4}$/.test(numStr)) continue;
    const val = Number(numStr);
    if (Number.isFinite(val) && val > 0) return { amount: val, matchedSpan: m[0] };
  }

  // Compound word numbers: e.g. "ek sau pachaas", "two hundred fifty", "dedh hazaar"
  const tokens = lower.replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean);
  let total = 0;
  let current = 0;
  let foundAny = false;
  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    const val = WORD_NUMBERS[tok];
    if (val === undefined) {
      if (foundAny && current > 0) break;
      continue;
    }
    foundAny = true;
    if (val === 150 || val === 250) {
      const nextToken = tokens[i + 1];
      const nextVal = nextToken ? WORD_NUMBERS[nextToken] : undefined;
      if (nextVal === 100) {
        current += val;
        i += 1;
      } else if (nextVal === 1000 || nextVal === 100000) {
        total += (val / 100) * nextVal;
        i += 1;
      } else {
        current += val;
      }
    } else if (val === 100 || val === 1000 || val === 100000) {
      current = (current === 0 ? 1 : current) * val;
      if (val >= 1000) {
        total += current;
        current = 0;
      }
    } else {
      current += val;
    }
  }
  const combined = total + current;
  if (foundAny && combined > 0) {
    return { amount: combined };
  }

  return { amount: null };
}

function resolveDateAndTime(segment: string, now = new Date()): { dateIso: string; transactionTime?: string } {
  const lower = normalizeSpeechNumerals(segment).toLowerCase();
  const base = new Date(now.getTime());

  // Relative day resolution
  if (/\b(?:day before yesterday|parson|परसों|परवा)\b/i.test(segment)) {
    base.setDate(base.getDate() - 2);
  } else if (/\b(?:yesterday|काल|कालच्या)\b/i.test(segment)) {
    base.setDate(base.getDate() - 1);
  } else if (/\bkal\b/i.test(lower)) {
    // In Hindi/Hinglish/Marathi expense tracking, "kal ... kiya/tha/khaya/ghetle/spent/paid" means yesterday.
    const isFutureIntent = /\b(?:dunga|denge|karunga|kal\s+(?:ko\s+)?(?:dena|milna|bhejunga))\b/i.test(lower);
    if (!isFutureIntent) {
      base.setDate(base.getDate() - 1);
    }
  }

  // Optional time resolution
  let transactionTime: string | undefined;
  const clockMatch = lower.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/);
  const hhmmMatch = lower.match(/\b(\d{1,2}):(\d{2})\b/);
  if (clockMatch) {
    let h = Number(clockMatch[1]);
    const m = clockMatch[2] ? Number(clockMatch[2]) : 0;
    if (clockMatch[3] === "pm" && h < 12) h += 12;
    if (clockMatch[3] === "am" && h === 12) h = 0;
    if (h <= 23 && m <= 59) {
      base.setHours(h, m, 0, 0);
      transactionTime = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    }
  } else if (hhmmMatch) {
    const h = Number(hhmmMatch[1]);
    const m = Number(hhmmMatch[2]);
    if (h <= 23 && m <= 59) {
      base.setHours(h, m, 0, 0);
      transactionTime = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    }
  } else if (/\b(?:morning|subah|सकाळी|सुबह)\b/i.test(segment)) {
    base.setHours(9, 0, 0, 0);
    transactionTime = "09:00";
  } else if (/\b(?:afternoon|dopahar|दुपारी|दोपहर)\b/i.test(segment)) {
    base.setHours(14, 0, 0, 0);
    transactionTime = "14:00";
  } else if (/\b(?:evening|shaam|संध्याकाळी|शाम)\b/i.test(segment)) {
    base.setHours(18, 30, 0, 0);
    transactionTime = "18:30";
  } else if (/\b(?:night|raat|रात्री|रात)\b/i.test(segment)) {
    base.setHours(21, 0, 0, 0);
    transactionTime = "21:00";
  }

  return { dateIso: base.toISOString(), transactionTime };
}

function detectPaymentMethodAndAccount(
  segment: string,
  accounts: Account[]
): { paymentMethod: string | null; accountTail?: string; matchedAccountId?: string } {
  const lower = segment.toLowerCase();
  let paymentMethod: string | null = null;

  if (/\b(?:upi|gpay|google\s*pay|phonepe|paytm|bhim|cred|यूपीआई)\b/i.test(lower)) {
    paymentMethod = "UPI";
  } else if (/\b(?:credit card)\b/i.test(lower)) {
    paymentMethod = "Credit Card";
  } else if (/\b(?:debit card|card|कार्ड)\b/i.test(lower)) {
    paymentMethod = "Card";
  } else if (/\b(?:cash|nakad|रोख|नकद)\b/i.test(lower)) {
    paymentMethod = "Cash";
  } else if (/\b(?:net\s*banking|neft|imps|rtgs|bank transfer)\b/i.test(lower)) {
    paymentMethod = "Bank Transfer";
  }

  const tailMatch = segment.match(/(?:account|a\/c|card|ending)\s*(?:number|no\.?)?\s*(\d{4})\b/i);
  const accountTail = tailMatch?.[1];

  let matchedAccount: Account | undefined;
  if (accountTail) {
    matchedAccount = accounts.find(
      (a) => a.name.includes(accountTail) || (a as Account & { accountNumber?: string }).accountNumber?.endsWith(accountTail)
    );
  }
  if (!matchedAccount) {
    matchedAccount = accounts.find((a) => {
      const bankWords = `${a.institution} ${a.name}`.toLowerCase().split(/\s+/).filter((w) => w.length >= 3);
      return bankWords.some((w) => lower.includes(w));
    });
  }
  if (!matchedAccount && paymentMethod === "Cash") {
    matchedAccount = accounts.find((a) => a.type === "cash");
  } else if (!matchedAccount && paymentMethod === "Credit Card") {
    matchedAccount = accounts.find((a) => a.type === "credit_card");
  }

  return {
    paymentMethod,
    accountTail,
    matchedAccountId: matchedAccount?.id,
  };
}

function detectTransactionType(segment: string): TransactionType {
  const lower = segment.toLowerCase();

  if (/\b(?:transfer(?:red)?|self\s*transfer|move(?:d)?\s+money|ट्रांसफर)\b/i.test(lower)) {
    return "transfer";
  }
  if (/\b(?:refund(?:ed)?|cashback|reimbursed|रिफंड|परतावा)\b/i.test(lower)) {
    return "refund";
  }
  if (
    /\b(?:received|got|earned|salary|credited|credit(?!\s*[-–]?\s*(?:card|limit|score)\b)|deposited|bonus|dividend|interest|income|mila|mile|milyale|aaya|aaye|aale|pagaar|pagar|मिला|मिले|मिळाले|आले|पगार|प्राप्त)\b/i.test(
      segment
    )
  ) {
    return "income";
  }
  return "expense";
}

const MERCHANT_LEAD_CLASS = "[A-Za-z\\u0904-\\u0939\\u0950\\u0958-\\u0961\\u0971-\\u097F]";
const DEV_COMBINING_MARKS =
  "\\u0900|\\u0901|\\u0902|\\u0903|\\u093A|\\u093B|\\u093C|\\u093D|\\u093E|\\u093F|\\u0940|\\u0941|\\u0942|\\u0943|\\u0944|\\u0945|\\u0946|\\u0947|\\u0948|\\u0949|\\u094A|\\u094B|\\u094C|\\u094D|\\u094E|\\u094F|\\u0951|\\u0952|\\u0953|\\u0954|\\u0955|\\u0956|\\u0957|\\u0962|\\u0963";
const MERCHANT_TRAIL_CHAR = `(?:${MERCHANT_LEAD_CLASS}|${DEV_COMBINING_MARKS})`;
const MERCHANT_BODY_SPACE = `(?:${MERCHANT_LEAD_CLASS}|\\s|${DEV_COMBINING_MARKS})`;
const MERCHANT_BODY_AMP = `(?:${MERCHANT_LEAD_CLASS}|\\s|&|${DEV_COMBINING_MARKS})`;

const FROM_MERCHANT_REGEX = new RegExp(
  `\\b(?:from|by)\\s+(?:my\\s+)?(${MERCHANT_LEAD_CLASS}${MERCHANT_BODY_SPACE}{1,30}?)(?=\\s+(?:via|by|using|today|yesterday|for|on|through|अज|आज|काल)\\b|[.,;!?]|$)`,
  "i"
);
const TO_AT_MERCHANT_REGEX = new RegExp(
  `\\b(?:to|at|towards|on|for)\\s+(${MERCHANT_LEAD_CLASS}${MERCHANT_BODY_AMP}{1,35}?)(?=\\s+(?:via|by|using|through|today|yesterday|with|from|on|in|for|pe|par)\\b|[.,;!?]|$)`,
  "i"
);
const HINGLISH_FROM_REGEX = new RegExp(
  `(${MERCHANT_LEAD_CLASS}${MERCHANT_TRAIL_CHAR}*(?:\\s+${MERCHANT_LEAD_CLASS}${MERCHANT_TRAIL_CHAR}*)?)\\s+se\\s+(?:aaya|aaye|mila|mile|prapt)`,
  "i"
);
const HINGLISH_FOR_REGEX = new RegExp(
  `\\b(?:ke\\s+liye|ka|ki|ke|pe|par|var|sathi|ला|साठी|वर)\\s+(${MERCHANT_LEAD_CLASS}${MERCHANT_BODY_AMP}{1,35}?)(?=\\s+(?:khaya|piya|liya|liye|diya|diye|kiya|kiye|kharch|khareeda|bharla|ghetle|dile|kele|tha|thi|ke\\s+liye|via|se|from)\\b|[.,;!?]|$)`,
  "i"
);
const BEFORE_KE_LIYE_REGEX = new RegExp(
  `^(${MERCHANT_LEAD_CLASS}${MERCHANT_BODY_AMP}{1,30}?)\\s+(?:ke\\s+liye|ke\\s+liya|sathi|साठी)\\b`,
  "i"
);

function extractDescriptionAndMerchant(
  segment: string,
  txType: TransactionType,
  amountSpan?: string
): { description: string; merchant: string | null } {
  let cleaned = normalizeSpeechNumerals(segment);
  if (amountSpan) {
    cleaned = cleaned.replace(amountSpan, " ");
  }

  // Extract explicit merchant / person ("from my father", "to Swiggy", "at Amazon", "papa se")
  let merchant: string | null = null;
  const fromMatch = cleaned.match(FROM_MERCHANT_REGEX);
  const toAtMatch = cleaned.match(TO_AT_MERCHANT_REGEX);
  const hinglishFrom = cleaned.match(HINGLISH_FROM_REGEX);
  const hinglishFor = cleaned.match(HINGLISH_FOR_REGEX);
  const beforeKeLiye = cleaned.match(BEFORE_KE_LIYE_REGEX);

  if (txType === "income" || txType === "refund") {
    if (fromMatch?.[1]) merchant = capitalizeWords(fromMatch[1].trim());
    else if (hinglishFrom?.[1]) merchant = capitalizeWords(hinglishFrom[1].trim());
  } else {
    if (beforeKeLiye?.[1]) merchant = capitalizeWords(beforeKeLiye[1].trim());
    else if (hinglishFor?.[1]) merchant = capitalizeWords(hinglishFor[1].trim());
    else if (toAtMatch?.[1]) merchant = capitalizeWords(toAtMatch[1].trim());
  }

  // Strip filler pronouns, numbers, currency words, verbs, and time words for a clean description
  const stripped = cleaned
    .replace(/\b(?:i|me|my|maine|mein|mi|aaj|kal|parson|today|yesterday|spent|spend|paid|pay|bought|buy|ordered|gave|received|got|earned|credited|credit(?!\s*[-–]?\s*(?:card|limit|score)\b)|deposited|debited|kharch|kiya|kiye|khaya|piya|diya|diye|liya|liye|khareeda|khareedi|bharla|dile|ghetle|kele|mila|mile|milyale|tha|thi|the|rupees?|rupaye|rupay|rs\.?|inr|bucks|via|using|through|with|by|in|on|at|for|to|from|the|a|an|ke\s+liye|ka|ki|ke|ko|se|pe|par|var|sathi|madhe)\b/gi, " ")
    .replace(/\b(?:₹|\$)\b/g, " ")
    .replace(/(?:^|\s)(?:मैंने|मैं|आज|कल|परसों|मी|रुपये|रुपए|खर्च|किए|किया|खाया|पिया|दिए|लिए|खरीदा|खरीदी|मिला|मिले|मिळाले|घेतले|घेतली|दिले|दिली|केले|केला|की|का|के|को|से|वर|साठी|ला)(?=\s|$)/gu, " ")
    .replace(/\b(?:aur|ani)\b/gi, "&")
    .replace(/\b\d+(?:\.\d+)?\b/g, " ")
    .replace(/\b(?:upi|gpay|google\s*pay|phonepe|paytm|cash|nakad|debit\s*card|credit\s*card|card|net\s*banking)\b/gi, " ")
    .replace(/[^\p{L}\p{M}\p{N}\s&-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

  let description = stripped ? capitalizeWords(stripped) : "";
  if (txType === "income" && fromMatch?.[1] && !description.toLowerCase().includes(fromMatch[1].trim().toLowerCase())) {
    description = description ? `${description} (${capitalizeWords(fromMatch[1].trim())})` : `Received from ${capitalizeWords(fromMatch[1].trim())}`;
  }
  if (!description && merchant) description = merchant;
  if (/^(?:aur|and|ani|ya|or)$/i.test(description)) description = "";

  // Format clean merchant (only keep merchant if it identifies a counterparty / store / app, not generic food word alone unless explicit store)
  const genericWords = new Set(["from", "my", "this", "that", "it", "spent", "paid", "rupees"]);
  if (merchant && genericWords.has(merchant.toLowerCase())) merchant = null;

  return { description, merchant };
}

function capitalizeWords(value: string): string {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * Splits a multi-expense spoken sentence ONLY when multiple clauses carry distinct amounts.
 * e.g. "20 rupaye ka chai aur 50 ka samosa" -> 2 segments
 * e.g. "Coffee aur snacks pe 120 kharch kiye" -> 1 segment (only 1 amount!)
 */
export function splitVoiceMultiTransactions(transcript: string): string[] {
  const normalized = normalizeSpeechNumerals(transcript).trim();
  if (!normalized) return [];

  const candidateParts = normalized
    .split(/\s+(?:and|aur|ani|then|uske baad|plus|आणि|और|तसेच)\s+|(?<!\d),(?!\d)|;/i)
    .map((part) => part.trim())
    .filter(Boolean);

  if (candidateParts.length <= 1) return [transcript];

  const partsWithAmount = candidateParts.filter((part) => parseWordOrDigitAmount(part).amount !== null);
  if (partsWithAmount.length >= 2) {
    return partsWithAmount;
  }

  return [transcript];
}

export function buildVoiceDraftFromSegment(
  segment: string,
  options?: {
    accounts?: Account[];
    customCategories?: CustomCategory[];
    languageHint?: VoiceLanguage;
    now?: Date;
  }
): VoiceTransactionDraft {
  const accounts = options?.accounts ?? [];
  const customCategories = options?.customCategories ?? [];
  const language = options?.languageHint ?? detectVoiceLanguage(segment);
  const txType = detectTransactionType(segment);
  const { amount, matchedSpan } = parseWordOrDigitAmount(segment);
  const { dateIso, transactionTime } = resolveDateAndTime(segment, options?.now ?? new Date());
  const { paymentMethod, accountTail, matchedAccountId } = detectPaymentMethodAndAccount(segment, accounts);
  const { description, merchant } = extractDescriptionAndMerchant(segment, txType, matchedSpan);

  const combinedForCategory = [description, merchant, segment].filter(Boolean).join(" ");
  const detectedCat = detectVoiceCategory(combinedForCategory, txType, customCategories);

  const missingFields: VoiceMissingField[] = [];
  if (amount === null || amount <= 0) missingFields.push("amount");
  if (!description || description.length < 2) missingFields.push("description");

  let clarificationPrompt: string | undefined;
  let clarificationNeeded = false;
  if (missingFields.includes("amount")) {
    clarificationNeeded = true;
    clarificationPrompt = description
      ? `How much did you ${txType === "income" ? "receive" : "spend"} for "${description}"?`
      : "What was the amount of this transaction?";
  } else if (missingFields.includes("description")) {
    clarificationNeeded = true;
    clarificationPrompt =
      txType === "income"
        ? `Where did you receive ₹${amount} from?`
        : `What did you spend ₹${amount} on?`;
  }

  const confidence = clarificationNeeded
    ? 0.45
    : Number(
        Math.min(
          0.98,
          (amount ? 0.4 : 0) + (description ? 0.28 : 0) + detectedCat.confidence * 0.3
        ).toFixed(2)
      );

  return {
    tempId: `voice-${createId()}`,
    type: txType,
    amount,
    currency: "INR",
    description: description || (txType === "income" ? "Voice Income" : "Unspecified Expense"),
    merchant,
    category: missingFields.includes("description") ? (txType === "income" ? "Other Income" : "Miscellaneous") : detectedCat.category,
    subcategory: missingFields.includes("description") ? undefined : detectedCat.subcategory,
    paymentMethod,
    accountTail,
    matchedAccountId,
    date: dateIso,
    transactionTime,
    source: "voice",
    language,
    confidence,
    requiresConfirmation: true,
    clarificationNeeded,
    clarificationPrompt,
    missingFields,
    rawSegment: segment,
  };
}

/**
 * Main entry point: parses any spoken or typed voice transcript (single or multi-transaction)
 * in English, Hindi, Hinglish, or Marathi.
 */
export function parseVoiceTranscript(
  transcript: string,
  options?: {
    accounts?: Account[];
    customCategories?: CustomCategory[];
    languageHint?: VoiceLanguage;
    now?: Date;
  }
): VoiceParseResult {
  const clean = (transcript || "").trim();
  const detectedLanguage = options?.languageHint ?? detectVoiceLanguage(clean);

  if (!clean) {
    return {
      transcript: "",
      detectedLanguage,
      isCommand: false,
      items: [],
      needsClarification: true,
      clarificationPrompt: "Tap the mic and say a transaction like \"Spent 60 rupees on veg biryani\".",
    };
  }

  const segments = splitVoiceMultiTransactions(clean);
  const items = segments.map((segment) =>
    buildVoiceDraftFromSegment(segment, {
      accounts: options?.accounts,
      customCategories: options?.customCategories,
      languageHint: detectedLanguage,
      now: options?.now,
    })
  );

  const firstUnclear = items.find((item) => item.clarificationNeeded);
  return {
    transcript: clean,
    detectedLanguage,
    isCommand: false,
    items,
    needsClarification: Boolean(firstUnclear),
    clarificationPrompt: firstUnclear?.clarificationPrompt,
  };
}

/**
 * Applies a spoken or typed clarification answer back onto a waiting VoiceTransactionDraft.
 */
export function applyClarificationToDraft(
  draft: VoiceTransactionDraft,
  answerText: string,
  options?: { accounts?: Account[]; customCategories?: CustomCategory[] }
): VoiceTransactionDraft {
  const answer = (answerText || "").trim();
  if (!answer) return draft;

  const combinedText = `${draft.rawSegment} ${answer}`.trim();
  const rebuilt = buildVoiceDraftFromSegment(combinedText, {
    accounts: options?.accounts,
    customCategories: options?.customCategories,
    languageHint: draft.language,
  });

  // Preserve original ID and resolved properties when already filled cleanly
  return {
    ...rebuilt,
    tempId: draft.tempId,
    amount: draft.amount ?? rebuilt.amount,
    date: draft.date,
    transactionTime: draft.transactionTime ?? rebuilt.transactionTime,
    paymentMethod: rebuilt.paymentMethod ?? draft.paymentMethod,
    matchedAccountId: rebuilt.matchedAccountId ?? draft.matchedAccountId,
  };
}
