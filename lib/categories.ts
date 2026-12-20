import { getPrivateStorageKey, getPrivateStorageUserId } from "./privateStorage";
import { readSecureLedger, writeSecureLedger } from "./secureLedgerStorage";
import { TransactionType } from "./types";

const CUSTOM_CATEGORIES_KEY = "financeos_custom_categories_v1";

export type CategoryDefinition = {
  id: string;
  name: string;
  kind: "expense" | "income" | "both";
  icon: string;
  color: string;
  subcategories: string[];
  keywords: string[];
};

export const FINANCE_CATEGORIES: CategoryDefinition[] = [
  {
    id: "food",
    name: "Food",
    kind: "expense",
    icon: "restaurant",
    color: "#F97316",
    subcategories: ["Groceries", "Restaurant", "Snacks", "Tea & Coffee", "Delivery", "Street Food"],
    keywords: [
      "food", "idli", "dosa", "vada", "samosa", "biryani", "veg biryani", "lunch", "dinner", "breakfast",
      "snack", "snacks", "chai", "tea", "coffee", "chaha", "vadapav", "vada pav", "pav bhaji", "poha", "upma",
      "pizza", "burger", "momos", "maggi", "roti", "sabzi", "khana", "jevan", "nasta", "nashta", "tiffin",
      "swiggy", "zomato", "blinkit", "zepto", "bigbasket", "grocery", "groceries", "kirana", "sabji", "सब्जी", "सब्ज़ी",
      "vegetables", "fruits", "milk", "dudh", "bread", "paneer", "hotel", "restaurant", "cafe", "bakery",
      "चाय", "कॉफी", "खाना", "नाश्ता", "भाजी", "चहा", "जेवण", "बिरयानी", "मिठाई", "sweet",
    ],
  },
  {
    id: "transport",
    name: "Transport",
    kind: "expense",
    icon: "car",
    color: "#38BDF8",
    subcategories: ["Fuel", "Public Transport", "Taxi / Auto", "Parking & Toll"],
    keywords: [
      "petrol", "diesel", "fuel", "cng", "auto", "rickshaw", "riksha", "taxi", "cab", "uber", "ola", "rapido",
      "bus", "metro", "local train", "train ticket", "shuttle", "metro card", "fastag", "toll", "parking",
      "petrol pump", "petrol bharla", "पेट्रोल", "ऑटो", "रिक्शा", "टैक्सी", "बस", "मेट्रो", "प्रवास",
    ],
  },
  {
    id: "travel",
    name: "Travel",
    kind: "expense",
    icon: "airplane",
    color: "#0EA5E9",
    subcategories: ["Flights", "Trains", "Hotels", "Trips"],
    keywords: [
      "flight", "ticket", "irctc", "train", "indigo", "makemytrip", "goibibo", "ixigo", "air india",
      "hotel booking", "resort", "trip", "vacation", "travel", "safari", "यात्रा", "फ्लाइट", "होटल",
    ],
  },
  {
    id: "shopping",
    name: "Shopping",
    kind: "expense",
    icon: "bag-handle",
    color: "#EC4899",
    subcategories: ["Clothing", "Electronics", "Household", "Gifts"],
    keywords: [
      "shopping", "clothes", "shirt", "tshirt", "t-shirt", "jeans", "shoes", "slippers", "saree", "dress",
      "kapde", "kapda", "kapde khareede", "amazon", "flipkart", "myntra", "ajio", "meesho", "nykaa",
      "electronics", "charger", "earphones", "headphones", "watch", "bag", "kitchen", "household",
      "कपड़े", "खरीदारी", "शॉपिंग", "खरेदी", "चप्पल", "जूते",
    ],
  },
  {
    id: "entertainment",
    name: "Entertainment",
    kind: "expense",
    icon: "film",
    color: "#A855F7",
    subcategories: ["Movies", "Games", "Events"],
    keywords: [
      "movie", "cinema", "film", "pvr", "inox", "bookmyshow", "game", "gaming", "bowling", "concert",
      "party", "club", "event", "show", "ticket", "मूवी", "सिनेमा", "पिक्चर", "चित्रपट",
    ],
  },
  {
    id: "bills",
    name: "Bills",
    kind: "expense",
    icon: "receipt",
    color: "#EAB308",
    subcategories: ["Electricity", "Water", "Gas", "Mobile Recharge", "Internet"],
    keywords: [
      "bill", "electricity", "bijli", "light bill", "water bill", "pani bill", "gas", "cylinder", "lpg",
      "recharge", "mobile recharge", "jio", "airtel", "vi", "bsnl", "wifi", "wi-fi", "broadband", "internet",
      "fiber", "dth", "tata power", "bescom", "msedcl", "बिजली", "बिल", "रिचार्ज", "गैस", "वायफाय", "रिचार्ज केला",
    ],
  },
  {
    id: "rent",
    name: "Rent",
    kind: "expense",
    icon: "home",
    color: "#6366F1",
    subcategories: ["House Rent", "PG / Hostel", "Maintenance"],
    keywords: [
      "rent", "kiraya", "bhada", "house rent", "room rent", "flat rent", "pg", "hostel", "maintenance",
      "society", "nobroker", "mygate", "किराया", "भाडे", "भाडं", "मकान किराया",
    ],
  },
  {
    id: "healthcare",
    name: "Healthcare",
    kind: "expense",
    icon: "medkit",
    color: "#10B981",
    subcategories: ["Doctor", "Medicines", "Hospital", "Diagnostics"],
    keywords: [
      "medicine", "medicines", "dawai", "dava", "aushadh", "औषध", "दवाई", "दवा", "doctor", "clinic",
      "hospital", "pharmacy", "medical", "chemist", "apollo", "pharmeasy", "1mg", "checkup", "blood test",
      "dental", "dentist", "tablet", "capsules", "डॉक्टर", "अस्पताल", "दवाखाना",
    ],
  },
  {
    id: "education",
    name: "Education",
    kind: "expense",
    icon: "school",
    color: "#14B8A6",
    subcategories: ["Tuition & Fees", "Books", "Courses"],
    keywords: [
      "fees", "fee", "school", "college", "tuition", "coaching", "class", "classes", "book", "books",
      "kitab", "pustak", "notebook", "pen", "stationery", "course", "udemy", "coursera", "exam",
      "किताब", "पुस्तक", "फीस", "अभ्यास", "शाळा",
    ],
  },
  {
    id: "personal_care",
    name: "Personal Care",
    kind: "expense",
    icon: "sparkles",
    color: "#F472B6",
    subcategories: ["Salon", "Fitness", "Skincare"],
    keywords: [
      "salon", "haircut", "barber", "parlour", "parlor", "gym", "fitness", "yoga", "protein", "skincare",
      "soap", "shampoo", "grooming", "spa", "सलून", "कटिंग", "जिम",
    ],
  },
  {
    id: "subscriptions",
    name: "Subscriptions",
    kind: "expense",
    icon: "repeat",
    color: "#8B5CF6",
    subcategories: ["OTT", "Music", "Software & Cloud"],
    keywords: [
      "subscription", "netflix", "prime", "amazon prime", "hotstar", "spotify", "youtube", "icloud",
      "google one", "chatgpt", "audible", "sonyliv", "zee5", "membership",
    ],
  },
  {
    id: "investments",
    name: "Investments",
    kind: "expense",
    icon: "trending-up",
    color: "#22C55E",
    subcategories: ["SIP", "Mutual Funds", "Stocks", "Gold", "Fixed Deposit"],
    keywords: [
      "sip", "mutual fund", "mf", "stock", "stocks", "shares", "nifty", "equity", "zerodha", "groww",
      "upstox", "gold", "fd", "fixed deposit", "ppf", "nps", "invest", "investment", "निवेश", "गुंतवणूक",
    ],
  },
  {
    id: "savings",
    name: "Savings",
    kind: "expense",
    icon: "shield-checkmark",
    color: "#06B6D4",
    subcategories: ["Emergency Fund", "Savings Goal", "Piggy Bank"],
    keywords: ["saving", "savings", "emergency fund", "bachat", "बचत", "goal deposit", "rd"],
  },
  {
    id: "loans",
    name: "Loans & EMI",
    kind: "expense",
    icon: "card",
    color: "#EF4444",
    subcategories: ["EMI", "Home Loan", "Car Loan", "Credit Card Bill"],
    keywords: ["emi", "loan", "karz", "installment", "repayment", "credit card bill", "किस्त", "हप्ता", "कर्ज"],
  },
  {
    id: "family",
    name: "Family & Gifts",
    kind: "both",
    icon: "people",
    color: "#FB7185",
    subcategories: ["Family Support", "Parents", "Gifts", "Donations"],
    keywords: [
      "father", "dad", "papa", "pita", "baba", "babaji", "mother", "mom", "mummy", "maa", "aai",
      "brother", "bhai", "sister", "didi", "friend", "dost", "gift", "present", "bhet", "charity",
      "donation", "temple", "mandir", "पापा", "पप्पा", "मम्मी", "आई", "बाबा", "गिफ्ट", "भेट", "घर",
    ],
  },
  {
    id: "salary",
    name: "Salary",
    kind: "income",
    icon: "briefcase",
    color: "#10B981",
    subcategories: ["Monthly Salary", "Bonus", "Stipend"],
    keywords: ["salary", "payroll", "paycheck", "bonus", "stipend", "pagar", "tankhwa", "पगार", "तनख्वाह", "वेतन"],
  },
  {
    id: "freelance",
    name: "Business & Freelance",
    kind: "income",
    icon: "laptop",
    color: "#3B82F6",
    subcategories: ["Client Payment", "Consulting", "Business Sales"],
    keywords: ["client", "freelance", "project", "invoice", "consulting", "commission", "sales", "dukaan", "business"],
  },
  {
    id: "dividend",
    name: "Dividend & Interest",
    kind: "income",
    icon: "cash",
    color: "#14B8A6",
    subcategories: ["Bank Interest", "Dividend", "FD Maturity"],
    keywords: ["interest", "dividend", "byaj", "व्याज", "ब्याज", "maturity", "return"],
  },
  {
    id: "refund",
    name: "Refund",
    kind: "income",
    icon: "refresh-circle",
    color: "#2DD4BF",
    subcategories: ["Merchant Refund", "Cashback"],
    keywords: ["refund", "cashback", "return", "reimbursement", "रिफंड", "वापसी", "परतावा"],
  },
  {
    id: "misc",
    name: "Miscellaneous",
    kind: "both",
    icon: "ellipsis-horizontal-circle",
    color: "#94A3B8",
    subcategories: ["General", "Uncategorized"],
    keywords: [],
  },
];

export type CustomCategory = {
  id: string;
  name: string;
  kind: "expense" | "income" | "both";
  subcategories: string[];
  keywords: string[];
};

const SUBCATEGORY_RULES: Array<{ pattern: RegExp; category: string; subcategory: string }> = [
  { pattern: /\b(?:chai|tea|coffee|chaha|starbucks|cafe|cappuccino|latte|चाय|चहा|कॉफी)\b/i, category: "Food", subcategory: "Tea & Coffee" },
  { pattern: /\b(?:swiggy|zomato|eatsure|ubereats|delivery)\b/i, category: "Food", subcategory: "Delivery" },
  { pattern: /\b(?:kirana|grocer|vegetables?|sabzi|sabji|milk|dudh|blinkit|zepto|bigbasket|dmart|fruits?|भाजी|सब्जी|सब्ज़ी)\b/i, category: "Food", subcategory: "Groceries" },
  { pattern: /\b(?:samosa|vadapav|vada pav|chaat|pani puri|snacks?|chips|biscuit|kachori|pakora|नाश्ता)\b/i, category: "Food", subcategory: "Snacks" },
  { pattern: /\b(?:idli|dosa|biryani|lunch|dinner|breakfast|restaurant|hotel|thali|pizza|burger|meal|खाना|जेवण|बिरयानी)\b/i, category: "Food", subcategory: "Restaurant" },
  { pattern: /\b(?:petrol|diesel|cng|fuel|shell|indianoil|bpcl|hpcl|पेट्रोल)\b/i, category: "Transport", subcategory: "Fuel" },
  { pattern: /\b(?:auto|rickshaw|riksha|cab|taxi|uber|ola|rapido|ऑटो|रिक्शा|टैक्सी)\b/i, category: "Transport", subcategory: "Taxi / Auto" },
  { pattern: /\b(?:bus|metro|train|local|pass|dmrc|bmtc|बस|मेट्रो)\b/i, category: "Transport", subcategory: "Public Transport" },
  { pattern: /\b(?:recharge|prepaid|postpaid|jio|airtel|vi|bsnl|रिचार्ज)\b/i, category: "Bills", subcategory: "Mobile Recharge" },
  { pattern: /\b(?:wifi|wi-fi|internet|broadband|fiber|act fibernet|वायफाय)\b/i, category: "Bills", subcategory: "Internet" },
  { pattern: /\b(?:electricity|bijli|light bill|power|tata power|bescom|msedcl|बिजली)\b/i, category: "Bills", subcategory: "Electricity" },
  { pattern: /\b(?:gas|cylinder|lpg|गैस)\b/i, category: "Bills", subcategory: "Gas" },
  { pattern: /\b(?:water|pani bill|पानी)\b/i, category: "Bills", subcategory: "Water" },
  { pattern: /\b(?:medicine|tablet|pharmacy|dawai|dava|aushadh|chemist|दवाई|दवा|औषध)\b/i, category: "Healthcare", subcategory: "Medicines" },
  { pattern: /\b(?:doctor|clinic|consultation|डॉक्टर)\b/i, category: "Healthcare", subcategory: "Doctor" },
  { pattern: /\b(?:hospital|surgery|admit|अस्पताल|दवाखाना)\b/i, category: "Healthcare", subcategory: "Hospital" },
  { pattern: /\b(?:sip|mutual fund|mf)\b/i, category: "Investments", subcategory: "SIP" },
  { pattern: /\b(?:stock|shares|equity|zerodha|groww)\b/i, category: "Investments", subcategory: "Stocks" },
  { pattern: /\b(?:netflix|prime|hotstar|zee5|sonyliv|ott)\b/i, category: "Subscriptions", subcategory: "OTT" },
  { pattern: /\b(?:spotify|apple music|music)\b/i, category: "Subscriptions", subcategory: "Music" },
  { pattern: /\b(?:clothes|shirt|jeans|dress|shoes|tshirt|t-shirt|kapde|कपड़े|खरेदी)\b/i, category: "Shopping", subcategory: "Clothing" },
];

export function detectVoiceCategory(
  text: string,
  txType: TransactionType = "expense",
  customCategories: CustomCategory[] = []
): { category: string; subcategory?: string; confidence: number } {
  const normalized = (text || "").toLowerCase().trim();
  if (!normalized) {
    return {
      category: txType === "income" ? "Other Income" : "Miscellaneous",
      confidence: 0.25,
    };
  }

  for (const custom of customCategories) {
    const matchesKind = custom.kind === "both" || (txType === "income" ? custom.kind === "income" : custom.kind === "expense");
    if (!matchesKind) continue;
    if (
      normalized.includes(custom.name.toLowerCase()) ||
      custom.keywords.some((kw) => normalized.includes(kw.toLowerCase()))
    ) {
      return {
        category: custom.name,
        subcategory: custom.subcategories[0],
        confidence: 0.9,
      };
    }
  }

  for (const rule of SUBCATEGORY_RULES) {
    if (rule.pattern.test(normalized)) {
      return {
        category: rule.category,
        subcategory: rule.subcategory,
        confidence: 0.92,
      };
    }
  }

  let bestMatch: { name: string; subcategory?: string; hits: number } | null = null;
  for (const cat of FINANCE_CATEGORIES) {
    if (txType === "income" && cat.kind === "expense") continue;
    if (txType === "expense" && cat.kind === "income") continue;
    let hits = 0;
    for (const kw of cat.keywords) {
      if (normalized.includes(kw.toLowerCase())) {
        hits += kw.length > 4 ? 2 : 1;
      }
    }
    if (hits > 0 && (!bestMatch || hits > bestMatch.hits)) {
      bestMatch = { name: cat.name, subcategory: cat.subcategories[0], hits };
    }
  }

  if (bestMatch) {
    return {
      category: bestMatch.name,
      subcategory: bestMatch.subcategory,
      confidence: Math.min(0.95, 0.72 + bestMatch.hits * 0.08),
    };
  }

  return {
    category: txType === "income" ? "Other Income" : "Miscellaneous",
    confidence: 0.4,
  };
}

export function getAllCategories(customCategories: CustomCategory[] = []): Array<{ name: string; subcategories: string[]; kind: "expense" | "income" | "both"; isCustom?: boolean }> {
  const builtIn = FINANCE_CATEGORIES.map((c) => ({
    name: c.name,
    subcategories: c.subcategories,
    kind: c.kind,
    isCustom: false,
  }));
  const custom = customCategories.map((c) => ({
    name: c.name,
    subcategories: c.subcategories,
    kind: c.kind,
    isCustom: true,
  }));
  return [...custom, ...builtIn];
}

export async function getCustomCategories(): Promise<CustomCategory[]> {
  const key = getPrivateStorageKey(CUSTOM_CATEGORIES_KEY);
  try {
    let { data } = await readSecureLedger<CustomCategory[]>(key);
    if (!Array.isArray(data) && getPrivateStorageUserId() === null) {
      data = (await readSecureLedger<CustomCategory[]>(CUSTOM_CATEGORIES_KEY)).data;
    }
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function addCustomCategory(input: {
  name: string;
  kind?: "expense" | "income" | "both";
  subcategories?: string[];
  keywords?: string[];
}): Promise<CustomCategory[]> {
  const cleanName = input.name.trim();
  if (!cleanName) throw new Error("Category name cannot be empty.");
  const existing = await getCustomCategories();
  if (existing.some((c) => c.name.toLowerCase() === cleanName.toLowerCase())) {
    throw new Error(`Category "${cleanName}" already exists.`);
  }
  const next: CustomCategory[] = [
    ...existing,
    {
      id: `cat-${Date.now()}`,
      name: cleanName,
      kind: input.kind ?? "expense",
      subcategories: (input.subcategories ?? []).map((s) => s.trim()).filter(Boolean),
      keywords: Array.from(
        new Set([cleanName.toLowerCase(), ...(input.keywords ?? []).map((k) => k.trim().toLowerCase())].filter(Boolean))
      ),
    },
  ];
  await writeSecureLedger(getPrivateStorageKey(CUSTOM_CATEGORIES_KEY), next);
  return next;
}

export async function removeCustomCategory(id: string): Promise<CustomCategory[]> {
  const existing = await getCustomCategories();
  const next = existing.filter((c) => c.id !== id);
  await writeSecureLedger(getPrivateStorageKey(CUSTOM_CATEGORIES_KEY), next);
  return next;
}
