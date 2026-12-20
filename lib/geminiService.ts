import { GoogleGenAI } from "@google/genai";
import { CustomCategory, getAllCategories } from "./categories";
import { CopilotMessage, buildFinancialSnapshot, processFinancialQuery } from "./copilotEngine";
import { isIncomeCashflowTransaction, isSameLocalMonth } from "./finance";
import {
  DEFAULT_GEMINI_MODEL,
  FAST_GEMINI_MODEL,
  GeminiModelId,
  getGeminiConfig,
} from "./geminiConfig";
import { createId } from "./id";
import { useFinanceStore } from "./store";
import { supabase } from "./supabase";
import { Account, Transaction, TransactionType } from "./types";
import { parseVoiceTranscript } from "./voiceParser";
import { VoiceLanguage, VoiceTransactionDraft } from "./voiceTypes";

export type AiProviderMode = "gemini_live" | "on_device_deterministic";
export type GeminiConnectionSource = "personal_key" | "supabase_edge" | "on_device";

type GeminiTaskType =
  | "copilot_qa"
  | "voice_parse"
  | "anomaly_and_budget_insights"
  | "nl_transaction_search"
  | "financial_report"
  | "receipt_scan";

export interface MinimizedFinancialContext {
  currency: "INR";
  accountsCount: number;
  liquidCash: number;
  creditCardDebt: number;
  loanDebt: number;
  totalInvestments: number;
  totalFDs: number;
  netWorth: number;
  thisMonthIncome: number;
  thisMonthExpense: number;
  lastMonthIncome: number;
  lastMonthExpense: number;
  thisWeekIncome: number;
  thisWeekExpense: number;
  topCategories: { category: string; amount: number; percent: number }[];
  budgetRemaining: number;
  upcomingRecurring: { name: string; amount: number; date: string; frequency: string }[];
  goalsSummary: { name: string; target: number; current: number }[];
  holdingsSummary: { assetClass: string; count: number; currentValue: number }[];
  investmentDisclaimer: string;
}

export const INVESTMENT_INFORMATIONAL_DISCLAIMER =
  "Informational only: portfolio values reflect manually entered or locally tracked records in FinanceOS and do not guarantee future returns or constitute financial advice.";

const CLIENT_RATE_WINDOW_MS = 60_000;
const CLIENT_MAX_CALLS_PER_MINUTE = 15;
const clientCallHistory: number[] = [];

function checkClientRateLimit(): boolean {
  const now = Date.now();
  while (clientCallHistory.length > 0 && now - clientCallHistory[0] >= CLIENT_RATE_WINDOW_MS) {
    clientCallHistory.shift();
  }
  if (clientCallHistory.length >= CLIENT_MAX_CALLS_PER_MINUTE) {
    return false;
  }
  clientCallHistory.push(now);
  return true;
}

function stripJsonFences(text: string): string {
  const trimmed = text.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

function selectModelForTask(task: GeminiTaskType, preferredModel: GeminiModelId): GeminiModelId {
  if (task === "nl_transaction_search" || task === "voice_parse" || task === "receipt_scan") {
    return preferredModel === "gemini-4-hydrogen" ? FAST_GEMINI_MODEL : preferredModel;
  }
  return preferredModel || DEFAULT_GEMINI_MODEL;
}

function buildSystemInstruction(task: GeminiTaskType): string {
  const baseGuardrails =
    "You are FinanceOS 2.0 Copilot. Respond ONLY in valid JSON matching the requested schema. " +
    "Never invent figures, balances, returns, or transactions; cite ONLY values present in the user-provided financialContext or image. " +
    "For investment topics, include an informational disclaimer stating insights are informational only and do not predict or guarantee returns.";

  switch (task) {
    case "copilot_qa":
      return (
        baseGuardrails +
        " Answer clearly in Indian Rupee formatting (₹) using strictly grounded ledger numbers."
      );
    case "nl_transaction_search":
      return (
        baseGuardrails +
        " Extract structured transaction search filter criteria from natural language queries."
      );
    case "voice_parse":
      return (
        baseGuardrails +
        " Extract spoken transaction item(s) accurately from English, Hindi, Hinglish, or Marathi phrases."
      );
    case "anomaly_and_budget_insights":
      return (
        baseGuardrails +
        " Highlight unusual spending spikes, budget risks, and recurring candidates grounded in the summary."
      );
    case "financial_report":
      return (
        baseGuardrails +
        " Produce an executive monthly or periodic financial brief with highlights, risks, and practical next actions."
      );
    case "receipt_scan":
      return (
        baseGuardrails +
        " Inspect the receipt image and extract merchant, total amount (INR number), YYYY-MM-DD date, expense category, payment method, and concise line-item summary."
      );
  }
}

function buildResponseSchema(task: GeminiTaskType): Record<string, unknown> {
  switch (task) {
    case "copilot_qa":
      return {
        type: "object",
        properties: {
          summary: { type: "string" },
          metrics: {
            type: "array",
            items: {
              type: "object",
              properties: {
                label: { type: "string" },
                value: { type: "string" },
                color: { type: "string", enum: ["green", "blue", "gold", "rose", "purple"] },
              },
              required: ["label", "value"],
            },
          },
          recommendations: { type: "array", items: { type: "string" } },
          followUps: { type: "array", items: { type: "string" } },
          disclaimer: { type: "string" },
        },
        required: ["summary", "recommendations", "followUps"],
      };
    case "nl_transaction_search":
      return {
        type: "object",
        properties: {
          explanation: { type: "string" },
          filters: {
            type: "object",
            properties: {
              textQuery: { type: ["string", "null"] },
              category: { type: ["string", "null"] },
              paymentMethod: { type: ["string", "null"] },
              type: { type: ["string", "null"], enum: ["income", "expense", "transfer", "refund", null] },
              minAmount: { type: ["number", "null"] },
              maxAmount: { type: ["number", "null"] },
              dateFrom: { type: ["string", "null"] },
              dateTo: { type: ["string", "null"] },
            },
          },
        },
        required: ["explanation", "filters"],
      };
    case "voice_parse":
      return {
        type: "object",
        properties: {
          items: {
            type: "array",
            items: {
              type: "object",
              properties: {
                type: { type: "string", enum: ["expense", "income", "transfer"] },
                amount: { type: ["number", "null"] },
                currency: { type: "string" },
                description: { type: "string" },
                category: { type: "string" },
                subcategory: { type: ["string", "null"] },
                merchant: { type: ["string", "null"] },
                paymentMethod: { type: ["string", "null"] },
                date: { type: "string" },
                requiresConfirmation: { type: "boolean" },
              },
              required: ["type", "description", "category", "requiresConfirmation"],
            },
          },
        },
        required: ["items"],
      };
    case "anomaly_and_budget_insights":
      return {
        type: "object",
        properties: {
          anomalies: {
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                detail: { type: "string" },
                severity: { type: "string", enum: ["info", "warning", "critical"] },
              },
              required: ["title", "detail", "severity"],
            },
          },
          budgetRecommendations: { type: "array", items: { type: "string" } },
          recurringCandidates: { type: "array", items: { type: "string" } },
          disclaimer: { type: "string" },
        },
        required: ["anomalies", "budgetRecommendations", "disclaimer"],
      };
    case "financial_report":
      return {
        type: "object",
        properties: {
          title: { type: "string" },
          highlights: { type: "array", items: { type: "string" } },
          risks: { type: "array", items: { type: "string" } },
          nextActions: { type: "array", items: { type: "string" } },
          disclaimer: { type: "string" },
        },
        required: ["title", "highlights", "risks", "nextActions", "disclaimer"],
      };
    case "receipt_scan":
      return {
        type: "object",
        properties: {
          merchant: { type: ["string", "null"] },
          amount: { type: ["number", "null"] },
          date: { type: ["string", "null"] },
          category: { type: "string" },
          paymentMethod: { type: ["string", "null"] },
          itemsSummary: { type: "string" },
          suggestedTags: { type: "array", items: { type: "string" } },
          confidence: { type: "number" },
        },
        required: ["category", "itemsSummary", "confidence"],
      };
  }
}

function extractSdkOutputText(interaction: any): string | null {
  if (!interaction) return null;
  if (typeof interaction.output_text === "string" && interaction.output_text.trim()) {
    return interaction.output_text;
  }
  const steps = Array.isArray(interaction.steps) ? interaction.steps : [];
  for (let idx = steps.length - 1; idx >= 0; idx--) {
    const step = steps[idx];
    if (step?.type !== "model_output") continue;
    const content = Array.isArray(step.content) ? step.content : [];
    const joined = content
      .map((part: any) => (part?.type === "text" && typeof part.text === "string" ? part.text : ""))
      .filter(Boolean)
      .join("");
    if (joined.trim()) return joined;
  }
  return null;
}

/**
 * Strips sensitive identifiers (account numbers, emails, phone numbers, raw SMS text)
 * before any backend or personal-key Gemini API call.
 */
export function buildMinimizedFinancialContext(
  state: ReturnType<typeof useFinanceStore.getState>,
  now = new Date()
): MinimizedFinancialContext {
  const snap = buildFinancialSnapshot(state, now);

  const byAssetClass = new Map<string, { assetClass: string; count: number; currentValue: number }>();
  for (const h of snap.holdings) {
    const key = h.assetClass || "other";
    const prev = byAssetClass.get(key) ?? { assetClass: key, count: 0, currentValue: 0 };
    prev.count += 1;
    prev.currentValue += Math.max(0, Number(h.quantity || 0) * Number(h.currentPrice || 0));
    byAssetClass.set(key, prev);
  }

  return {
    currency: "INR",
    accountsCount: snap.accountsCount,
    liquidCash: snap.liquidCash,
    creditCardDebt: snap.creditCardDebt,
    loanDebt: snap.loanDebt,
    totalInvestments: snap.totalInvestments,
    totalFDs: snap.totalFDs,
    netWorth: snap.netWorth,
    thisMonthIncome: snap.thisMonthIncome,
    thisMonthExpense: snap.thisMonthExpense,
    lastMonthIncome: snap.lastMonthIncome,
    lastMonthExpense: snap.lastMonthExpense,
    thisWeekIncome: snap.thisWeekIncome,
    thisWeekExpense: snap.thisWeekExpense,
    topCategories: snap.topCategories.slice(0, 8),
    budgetRemaining: snap.budgetLeft,
    upcomingRecurring: snap.upcomingBillOccurrences.slice(0, 8),
    goalsSummary: snap.activeGoals.slice(0, 8).map((g) => ({
      name: g.name,
      target: g.target,
      current: g.current,
    })),
    holdingsSummary: [...byAssetClass.values()],
    investmentDisclaimer: INVESTMENT_INFORMATIONAL_DISCLAIMER,
  };
}

type GeminiTaskResult<T> = {
  data: T;
  source: Exclude<GeminiConnectionSource, "on_device">;
  model: string;
  interactionId: string | null;
};

async function invokeGeminiWithPersonalKey<T = any>(
  task: GeminiTaskType,
  query: string,
  financialContext: Record<string, unknown>,
  options?: {
    apiKey?: string;
    preferredModel?: GeminiModelId;
    previousInteractionId?: string;
    imageBase64?: string;
    imageMimeType?: string;
  }
): Promise<GeminiTaskResult<T> | null> {
  const cfg = await getGeminiConfig();
  const apiKey = (options?.apiKey || cfg.apiKey || "").trim();
  if (!apiKey) return null;

  const model = selectModelForTask(task, options?.preferredModel || cfg.preferredModel);
  const ai = new GoogleGenAI({ apiKey });

  const textPayload = JSON.stringify({
    query: query.slice(0, 1600),
    financialContext,
  });

  const input: any =
    task === "receipt_scan" && options?.imageBase64 && options?.imageMimeType
      ? [
          { type: "text", text: textPayload },
          {
            type: "image",
            data: options.imageBase64,
            mime_type: options.imageMimeType,
          },
        ]
      : textPayload;

  const interaction = await ai.interactions.create({
    model,
    input,
    system_instruction: buildSystemInstruction(task),
    store: task === "copilot_qa",
    ...(task === "copilot_qa" && options?.previousInteractionId
      ? { previous_interaction_id: options.previousInteractionId }
      : {}),
    generation_config: {
      temperature: 0.2,
      max_output_tokens: 1200,
    },
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: buildResponseSchema(task),
    },
  });

  const text = extractSdkOutputText(interaction);
  if (!text) return null;
  const parsed = JSON.parse(stripJsonFences(text)) as T;
  return {
    data: parsed,
    source: "personal_key",
    model,
    interactionId: typeof interaction?.id === "string" ? interaction.id : null,
  };
}

async function invokeGeminiTask<T = any>(
  task: GeminiTaskType,
  query: string,
  financialContext: Record<string, unknown>,
  options?: {
    previousInteractionId?: string;
    imageBase64?: string;
    imageMimeType?: string;
  }
): Promise<GeminiTaskResult<T> | null> {
  const cfg = await getGeminiConfig();
  const model = selectModelForTask(task, cfg.preferredModel);

  // Check whether any live Gemini transport exists before consuming client rate-limit budget
  let sessionToken: string | null = null;
  if (!cfg.apiKey && supabase) {
    try {
      const sessionRes = await supabase.auth.getSession();
      sessionToken = sessionRes.data?.session?.access_token ?? null;
    } catch {
      sessionToken = null;
    }
  }

  if (!cfg.apiKey && !sessionToken) {
    return null;
  }

  if (!checkClientRateLimit()) return null;

  // Prefer user's encrypted personal Gemini key when explicitly configured on-device
  if (cfg.apiKey) {
    try {
      const direct = await invokeGeminiWithPersonalKey<T>(task, query, financialContext, {
        apiKey: cfg.apiKey,
        preferredModel: cfg.preferredModel,
        previousInteractionId: options?.previousInteractionId,
        imageBase64: options?.imageBase64,
        imageMimeType: options?.imageMimeType,
      });
      if (direct) return direct;
    } catch {
      // Fall through cleanly to Edge Function or local deterministic fallback
    }
  }

  if (supabase && sessionToken) {
    try {
      const { data, error } = await supabase.functions.invoke("gemini-copilot", {
        body: {
          task,
          query,
          model,
          previousInteractionId: options?.previousInteractionId,
          imageBase64: options?.imageBase64,
          imageMimeType: options?.imageMimeType,
          financialContext,
        },
      });

      if (!error && data?.ok === true && data.data) {
        return {
          data: data.data as T,
          source: "supabase_edge",
          model: typeof data.model === "string" ? data.model : model,
          interactionId: typeof data.interactionId === "string" ? data.interactionId : null,
        };
      }
    } catch {
      // Fall back cleanly to on-device engine
    }
  }

  return null;
}

export async function getActiveGeminiStatus(): Promise<{
  configured: boolean;
  source: GeminiConnectionSource;
  model: GeminiModelId;
  hasPersonalKey: boolean;
  hasSupabaseSession: boolean;
}> {
  const cfg = await getGeminiConfig();
  let hasSupabaseSession = false;
  if (supabase) {
    try {
      const session = await supabase.auth.getSession();
      hasSupabaseSession = Boolean(session.data?.session?.access_token);
    } catch {
      hasSupabaseSession = false;
    }
  }

  const source: GeminiConnectionSource = cfg.hasPersonalKey
    ? "personal_key"
    : hasSupabaseSession
    ? "supabase_edge"
    : "on_device";

  return {
    configured: cfg.hasPersonalKey || hasSupabaseSession,
    source,
    model: cfg.preferredModel,
    hasPersonalKey: cfg.hasPersonalKey,
    hasSupabaseSession,
  };
}

export async function verifyGeminiConnection(
  candidateApiKey?: string,
  preferredModel?: GeminiModelId
): Promise<{
  ok: boolean;
  source: GeminiConnectionSource;
  model: GeminiModelId;
  message: string;
}> {
  const cfg = await getGeminiConfig();
  const key = (candidateApiKey ?? cfg.apiKey ?? "").trim();
  const targetModel = preferredModel || cfg.preferredModel;

  if (key) {
    try {
      const ai = new GoogleGenAI({ apiKey: key });
      const res = await ai.interactions.create({
        model: targetModel,
        input: 'Respond with JSON {"ready": true}',
        store: false,
        generation_config: { temperature: 0, max_output_tokens: 32 },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: { ready: { type: "boolean" } },
            required: ["ready"],
          },
        },
      });
      const text = extractSdkOutputText(res);
      if (text) {
        return {
          ok: true,
          source: "personal_key",
          model: targetModel,
          message: `Connected directly via @google/genai (${targetModel}).`,
        };
      }
      return {
        ok: false,
        source: "personal_key",
        model: targetModel,
        message: "Gemini responded without output text. Check your API key permissions.",
      };
    } catch (error) {
      return {
        ok: false,
        source: "personal_key",
        model: targetModel,
        message: error instanceof Error ? error.message : "Could not authenticate with Google Gemini API.",
      };
    }
  }

  if (supabase) {
    try {
      const sessionRes = await supabase.auth.getSession();
      if (sessionRes.data?.session?.access_token) {
        const { data, error } = await supabase.functions.invoke("gemini-copilot", {
          body: { task: "health_check", model: targetModel },
        });
        if (!error && data?.ok === true) {
          return {
            ok: true,
            source: "supabase_edge",
            model: targetModel,
            message: `Supabase Gemini proxy (${targetModel}) is active.`,
          };
        }
        return {
          ok: false,
          source: "supabase_edge",
          model: targetModel,
          message:
            (data && typeof data.error === "string" && data.error) ||
            error?.message ||
            "Supabase Edge Function gemini-copilot is not reachable or lacks GEMINI_API_KEY.",
        };
      }
    } catch (error) {
      return {
        ok: false,
        source: "supabase_edge",
        model: targetModel,
        message: error instanceof Error ? error.message : "Could not reach Supabase Gemini proxy.",
      };
    }
  }

  return {
    ok: false,
    source: "on_device",
    model: targetModel,
    message: "No personal Gemini API key or active Supabase session is configured yet.",
  };
}

export async function askGeminiFinancialCopilot(
  query: string,
  state: ReturnType<typeof useFinanceStore.getState> = useFinanceStore.getState(),
  options?: { previousInteractionId?: string }
): Promise<{
  message: CopilotMessage;
  provider: AiProviderMode;
  source: GeminiConnectionSource;
  model?: string;
  interactionId?: string | null;
}> {
  const cleanQuery = (query || "").trim();
  const context = buildMinimizedFinancialContext(state);

  const live = await invokeGeminiTask<{
    summary?: string;
    metrics?: Array<{ label: string; value: string; color?: "green" | "blue" | "gold" | "rose" | "purple" }>;
    recommendations?: string[];
    followUps?: string[];
    disclaimer?: string;
  }>("copilot_qa", cleanQuery, context as unknown as Record<string, unknown>, {
    previousInteractionId: options?.previousInteractionId,
  });

  if (live?.data && typeof live.data.summary === "string" && live.data.summary.trim().length > 0) {
    const recs = Array.isArray(live.data.recommendations) && live.data.recommendations.length
      ? `\n\n${live.data.recommendations.map((r) => `• ${r}`).join("\n")}`
      : "";
    const disc = live.data.disclaimer || (/invest|portfolio|stock|mutual|fd/i.test(cleanQuery) ? `\n\n${INVESTMENT_INFORMATIONAL_DISCLAIMER}` : "");
    return {
      provider: "gemini_live",
      source: live.source,
      model: live.model,
      interactionId: live.interactionId,
      message: {
        id: `gemini_${createId()}`,
        sender: "copilot",
        timestamp: new Date().toISOString(),
        text: `${live.data.summary.trim()}${recs}${disc ? `\n\n${disc}` : ""}`,
        metrics: Array.isArray(live.data.metrics) ? live.data.metrics.slice(0, 4) : undefined,
        followUps: Array.isArray(live.data.followUps) ? live.data.followUps.slice(0, 4) : undefined,
      },
    };
  }

  // Deterministic grounded fallback using exact FinanceOS ledger figures
  const localMsg = processFinancialQuery(cleanQuery, state);
  return {
    provider: "on_device_deterministic",
    source: "on_device",
    message: localMsg,
  };
}

export interface NaturalLanguageSearchFilters {
  textQuery: string | null;
  category: string | null;
  paymentMethod: string | null;
  type: "income" | "expense" | "transfer" | "refund" | null;
  minAmount: number | null;
  maxAmount: number | null;
  minExclusive?: boolean;
  maxExclusive?: boolean;
  dateFrom: string | null;
  dateTo: string | null;
}

export interface NaturalLanguageSearchResult {
  matches: Transaction[];
  filters: NaturalLanguageSearchFilters;
  explanation: string;
  provider: AiProviderMode;
  source?: GeminiConnectionSource;
}

export function extractDeterministicSearchFilters(
  query: string,
  now = new Date()
): NaturalLanguageSearchFilters {
  const lower = (query || "").toLowerCase();

  let type: NaturalLanguageSearchFilters["type"] = null;
  if (/\b(?:income|salary|received|earned|credited)\b/.test(lower)) type = "income";
  else if (/\b(?:refund|cashback)\b/.test(lower)) type = "refund";
  else if (/\b(?:transfer|sent)\b/.test(lower)) type = "transfer";
  else if (/\b(?:expense|expenses|spent|paid|payments|purchases)\b/.test(lower)) type = "expense";

  let paymentMethod: string | null = null;
  if (/\b(?:upi|gpay|phonepe|paytm|bhim)\b/.test(lower)) paymentMethod = "UPI";
  else if (/\b(?:cash)\b/.test(lower)) paymentMethod = "Cash";
  else if (/\b(?:credit card|debit card|card)\b/.test(lower)) paymentMethod = "Card";

  let minAmount: number | null = null;
  let maxAmount: number | null = null;
  let minExclusive = false;
  let maxExclusive = false;
  const overMatch = lower.match(/\b(?:over|above|more than|greater than|>)\s*(?:rs\.?|inr|₹)?\s*(\d[\d,]*)/i);
  const underMatch = lower.match(/\b(?:under|below|less than|<)\s*(?:rs\.?|inr|₹)?\s*(\d[\d,]*)/i);
  if (overMatch?.[1]) {
    minAmount = Number(overMatch[1].replace(/,/g, ""));
    minExclusive = true;
  }
  if (underMatch?.[1]) {
    maxAmount = Number(underMatch[1].replace(/,/g, ""));
    maxExclusive = true;
  }

  let dateFrom: string | null = null;
  let dateTo: string | null = null;
  if (/\btoday\b/.test(lower)) {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    dateFrom = start.toISOString();
    dateTo = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59).toISOString();
  } else if (/\bthis week\b/.test(lower)) {
    const start = new Date(now);
    start.setDate(now.getDate() - 6);
    start.setHours(0, 0, 0, 0);
    dateFrom = start.toISOString();
  } else if (/\blast month\b/.test(lower)) {
    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
    dateFrom = start.toISOString();
    dateTo = end.toISOString();
  } else if (/\bthis month\b/.test(lower)) {
    dateFrom = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  }

  const categoryKeywords = [
    "food", "transport", "travel", "shopping", "entertainment", "bills",
    "rent", "healthcare", "education", "personal care", "subscriptions",
    "investments", "savings", "loans", "family", "salary",
  ];
  const category = categoryKeywords.find((kw) => lower.includes(kw)) ?? null;

  const strippedText = lower
    .replace(/\b(?:find|show|search|list|get|all|my|the|in|on|at|for|from|with|expenses?|transactions?|payments?|income|this week|this month|last month|today|over|above|more than|greater than|under|below|less than|upi|cash|card|credit card|debit card|rs|inr)\b/g, " ")
    .replace(/₹\s*\d[\d,]*/g, " ")
    .replace(/\b\d[\d,]*\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const textQuery = strippedText && (!category || strippedText !== category) ? strippedText : null;

  return {
    textQuery,
    category,
    paymentMethod,
    type,
    minAmount,
    maxAmount,
    minExclusive,
    maxExclusive,
    dateFrom,
    dateTo,
  };
}

export function applySearchFilters(
  transactions: Transaction[],
  filters: NaturalLanguageSearchFilters
): Transaction[] {
  return transactions.filter((t) => {
    if (filters.type && t.type !== filters.type) return false;
    if (filters.category && !(t.category || "").toLowerCase().includes(filters.category.toLowerCase())) {
      return false;
    }
    if (filters.paymentMethod && !(t.paymentMethod || "").toLowerCase().includes(filters.paymentMethod.toLowerCase())) {
      return false;
    }
    if (filters.minAmount !== null && (filters.minExclusive ? t.amount <= filters.minAmount : t.amount < filters.minAmount)) return false;
    if (filters.maxAmount !== null && (filters.maxExclusive ? t.amount >= filters.maxAmount : t.amount > filters.maxAmount)) return false;
    const tMs = new Date(t.date).getTime();
    if (filters.dateFrom && tMs < new Date(filters.dateFrom).getTime()) return false;
    if (filters.dateTo && tMs > new Date(filters.dateTo).getTime()) return false;
    if (filters.textQuery) {
      const hay = `${t.merchant || ""} ${t.note || ""} ${t.category || ""} ${t.subcategory || ""}`.toLowerCase();
      if (!hay.includes(filters.textQuery.toLowerCase())) return false;
    }
    return true;
  });
}

export async function searchTransactionsNaturalLanguage(
  query: string,
  state: ReturnType<typeof useFinanceStore.getState> = useFinanceStore.getState(),
  now = new Date()
): Promise<NaturalLanguageSearchResult> {
  const localFilters = extractDeterministicSearchFilters(query, now);
  const context = buildMinimizedFinancialContext(state, now);

  const live = await invokeGeminiTask<{
    explanation?: string;
    filters?: Partial<NaturalLanguageSearchFilters>;
  }>("nl_transaction_search", query, context as unknown as Record<string, unknown>);

  const filters: NaturalLanguageSearchFilters = live?.data?.filters
    ? {
        textQuery: live.data.filters.textQuery ?? localFilters.textQuery,
        category: live.data.filters.category ?? localFilters.category,
        paymentMethod: live.data.filters.paymentMethod ?? localFilters.paymentMethod,
        type: live.data.filters.type ?? localFilters.type,
        minAmount: live.data.filters.minAmount ?? localFilters.minAmount,
        maxAmount: live.data.filters.maxAmount ?? localFilters.maxAmount,
        minExclusive: localFilters.minExclusive,
        maxExclusive: localFilters.maxExclusive,
        dateFrom: live.data.filters.dateFrom ?? localFilters.dateFrom,
        dateTo: live.data.filters.dateTo ?? localFilters.dateTo,
      }
    : localFilters;

  const matches = applySearchFilters(state.transactions || [], filters);
  return {
    matches,
    filters,
    provider: live?.data?.filters ? "gemini_live" : "on_device_deterministic",
    source: live?.data?.filters ? live.source : "on_device",
    explanation:
      live?.data?.explanation ||
      `Found ${matches.length} matching transaction${matches.length === 1 ? "" : "s"} in your saved FinanceOS ledger.`,
  };
}

export interface SmartIntelligenceReport {
  provider: AiProviderMode;
  source?: GeminiConnectionSource;
  anomalies: Array<{ title: string; detail: string; severity: "info" | "warning" | "critical" }>;
  budgetRecommendations: string[];
  recurringCandidates: Array<{ merchant: string; averageAmount: number; occurrences: number }>;
  monthlySummary: string;
  disclaimer: string;
}

export function computeLocalSmartIntelligence(
  state: ReturnType<typeof useFinanceStore.getState>,
  now = new Date()
): Omit<SmartIntelligenceReport, "provider"> {
  const transactions = state.transactions || [];
  const expenses = transactions.filter((t) => t.type === "expense" || t.type === "fee");
  const snap = buildFinancialSnapshot(state, now);

  const byCategory = new Map<string, number[]>();
  for (const tx of expenses) {
    const key = tx.category || "Other";
    const list = byCategory.get(key) ?? [];
    list.push(tx.amount);
    byCategory.set(key, list);
  }
  const anomalies: SmartIntelligenceReport["anomalies"] = [];
  for (const tx of expenses.slice(0, 40)) {
    const group = byCategory.get(tx.category || "Other") ?? [];
    if (group.length < 3) continue;
    const mean = group.reduce((s, v) => s + v, 0) / group.length;
    if (tx.amount >= Math.max(500, mean * 2.2)) {
      anomalies.push({
        title: `Unusual ${tx.category} spike`,
        detail: `${tx.merchant || tx.category} (₹${tx.amount.toLocaleString("en-IN")}) is ${(tx.amount / mean).toFixed(1)}x your typical ${tx.category} spend.`,
        severity: tx.amount >= mean * 3 ? "warning" : "info",
      });
    }
  }

  const budgetRecommendations: string[] = [];
  for (const budget of state.budgets || []) {
    const spent = snap.topCategories.find((c) => c.category.toLowerCase() === budget.category.toLowerCase())?.amount ?? 0;
    if (budget.monthlyLimit > 0 && spent > budget.monthlyLimit) {
      budgetRecommendations.push(
        `${budget.category} exceeded its ₹${budget.monthlyLimit.toLocaleString("en-IN")} monthly limit by ₹${(spent - budget.monthlyLimit).toLocaleString("en-IN")}.`
      );
    } else if (budget.monthlyLimit > 0 && spent >= budget.monthlyLimit * 0.85) {
      budgetRecommendations.push(
        `${budget.category} is at ${Math.round((spent / budget.monthlyLimit) * 100)}% of its monthly budget.`
      );
    }
  }
  if (budgetRecommendations.length === 0 && snap.topCategories.length > 0 && !(state.budgets || []).length) {
    const top = snap.topCategories[0];
    budgetRecommendations.push(
      `Consider setting a monthly budget for ${top.category} (₹${top.amount.toLocaleString("en-IN")} recorded this month).`
    );
  }

  const existingRecurringNames = new Set((state.recurring || []).map((r) => r.name.toLowerCase()));
  const byMerchant = new Map<string, Transaction[]>();
  for (const tx of expenses) {
    const m = (tx.merchant || "").trim();
    if (!m || m.length < 2) continue;
    const key = m.toLowerCase();
    const list = byMerchant.get(key) ?? [];
    list.push(tx);
    byMerchant.set(key, list);
  }
  const recurringCandidates: SmartIntelligenceReport["recurringCandidates"] = [];
  for (const [, list] of byMerchant.entries()) {
    if (list.length < 2) continue;
    const displayName = (list[0].merchant || list[0].category).trim();
    if (existingRecurringNames.has(displayName.toLowerCase())) continue;
    const amounts = list.map((t) => t.amount);
    const avg = Math.round(amounts.reduce((s, v) => s + v, 0) / amounts.length);
    const withinTolerance = amounts.every((a) => Math.abs(a - avg) <= Math.max(25, avg * 0.15));
    const distinctMonths = new Set(list.map((t) => t.date.slice(0, 7)));
    if (withinTolerance && distinctMonths.size >= 2) {
      recurringCandidates.push({
        merchant: displayName,
        averageAmount: avg,
        occurrences: list.length,
      });
    }
  }

  const totalCashflowIncome = transactions
    .filter((t) => isIncomeCashflowTransaction(t))
    .filter((t) => isSameLocalMonth(t.date, now))
    .reduce((s, t) => s + t.amount, 0);

  const monthlySummary = `Recorded this month: ₹${totalCashflowIncome.toLocaleString("en-IN")} income vs ₹${snap.thisMonthExpense.toLocaleString("en-IN")} expenses across ${snap.expenseRecordCount} expense entries.`;

  return {
    anomalies: anomalies.slice(0, 5),
    budgetRecommendations: budgetRecommendations.slice(0, 5),
    recurringCandidates: recurringCandidates.slice(0, 5),
    monthlySummary,
    disclaimer: INVESTMENT_INFORMATIONAL_DISCLAIMER,
  };
}

export async function generateSmartFinancialIntelligence(
  state: ReturnType<typeof useFinanceStore.getState> = useFinanceStore.getState()
): Promise<SmartIntelligenceReport> {
  const local = computeLocalSmartIntelligence(state);
  const context = buildMinimizedFinancialContext(state);

  const live = await invokeGeminiTask<{
    anomalies?: Array<{ title: string; detail: string; severity: "info" | "warning" | "critical" }>;
    budgetRecommendations?: string[];
    disclaimer?: string;
  }>("anomaly_and_budget_insights", "Analyze spending patterns, anomalies, and budget health.", context as unknown as Record<string, unknown>);

  if (live?.data) {
    return {
      provider: "gemini_live",
      source: live.source,
      anomalies: Array.isArray(live.data.anomalies) && live.data.anomalies.length ? live.data.anomalies : local.anomalies,
      budgetRecommendations:
        Array.isArray(live.data.budgetRecommendations) && live.data.budgetRecommendations.length
          ? live.data.budgetRecommendations
          : local.budgetRecommendations,
      recurringCandidates: local.recurringCandidates,
      monthlySummary: local.monthlySummary,
      disclaimer: live.data.disclaimer || local.disclaimer,
    };
  }

  return {
    provider: "on_device_deterministic",
    source: "on_device",
    ...local,
  };
}

export interface FinancialReportBrief {
  provider: AiProviderMode;
  source: GeminiConnectionSource;
  model?: string;
  title: string;
  highlights: string[];
  risks: string[];
  nextActions: string[];
  disclaimer: string;
}

export async function generateFinancialReportWithGemini(
  state: ReturnType<typeof useFinanceStore.getState> = useFinanceStore.getState(),
  periodLabel = "Current Period"
): Promise<FinancialReportBrief> {
  const context = buildMinimizedFinancialContext(state);
  const localIntel = computeLocalSmartIntelligence(state);

  const live = await invokeGeminiTask<{
    title?: string;
    highlights?: string[];
    risks?: string[];
    nextActions?: string[];
    disclaimer?: string;
  }>(
    "financial_report",
    `Generate a concise executive financial report for ${periodLabel}.`,
    context as unknown as Record<string, unknown>
  );

  if (live?.data && Array.isArray(live.data.highlights) && live.data.highlights.length > 0) {
    return {
      provider: "gemini_live",
      source: live.source,
      model: live.model,
      title: live.data.title || `${periodLabel} Executive Summary`,
      highlights: live.data.highlights.slice(0, 5),
      risks: Array.isArray(live.data.risks) ? live.data.risks.slice(0, 4) : [],
      nextActions: Array.isArray(live.data.nextActions) ? live.data.nextActions.slice(0, 4) : [],
      disclaimer: live.data.disclaimer || INVESTMENT_INFORMATIONAL_DISCLAIMER,
    };
  }

  const savingsRate = context.thisMonthIncome > 0
    ? Math.round(((context.thisMonthIncome - context.thisMonthExpense) / context.thisMonthIncome) * 100)
    : 0;
  return {
    provider: "on_device_deterministic",
    source: "on_device",
    title: `${periodLabel} Deterministic Summary`,
    highlights: [
      localIntel.monthlySummary,
      `Estimated monthly savings rate: ${savingsRate}% · Net worth: ₹${context.netWorth.toLocaleString("en-IN")}.`,
      ...(context.topCategories[0]
        ? [`Top spend category: ${context.topCategories[0].category} (₹${context.topCategories[0].amount.toLocaleString("en-IN")}).`]
        : []),
    ],
    risks: localIntel.anomalies.map((a) => `${a.title}: ${a.detail}`).slice(0, 3),
    nextActions: localIntel.budgetRecommendations.slice(0, 3),
    disclaimer: INVESTMENT_INFORMATIONAL_DISCLAIMER,
  };
}

export async function parseVoiceTranscriptWithGemini(
  transcript: string,
  options?: {
    accounts?: Account[];
    customCategories?: CustomCategory[];
    languageHint?: VoiceLanguage;
  }
): Promise<{
  items: VoiceTransactionDraft[];
  provider: AiProviderMode;
  source: GeminiConnectionSource;
}> {
  const localParsed = parseVoiceTranscript(transcript, options);
  const categories = getAllCategories(options?.customCategories ?? []).map((c) => c.name);
  const accountOptions = (options?.accounts ?? []).map((a) => ({ id: a.id, type: a.type, name: a.name }));

  const live = await invokeGeminiTask<{
    items?: Array<{
      type?: TransactionType;
      amount?: number | null;
      currency?: string;
      description?: string;
      category?: string;
      subcategory?: string | null;
      merchant?: string | null;
      paymentMethod?: string | null;
      date?: string;
      requiresConfirmation?: boolean;
    }>;
  }>(
    "voice_parse",
    transcript,
    {
      availableCategories: categories,
      accountTypes: accountOptions.map((a) => a.type),
      languageHint: options?.languageHint ?? "auto",
      todayIso: new Date().toISOString().slice(0, 10),
    }
  );

  if (live?.data && Array.isArray(live.data.items) && live.data.items.length > 0) {
    const defaultAccountId = options?.accounts?.[0]?.id;
    const mapped: VoiceTransactionDraft[] = live.data.items.map((item) => {
      const amount = typeof item.amount === "number" && Number.isFinite(item.amount) && item.amount > 0
        ? item.amount
        : null;
      const description = (item.description || item.merchant || "Voice Transaction").trim();
      const missingFields: VoiceTransactionDraft["missingFields"] = [];
      if (!amount) missingFields.push("amount");
      if (!description) missingFields.push("description");

      return {
        tempId: createId(),
        type: item.type === "income" || item.type === "transfer" ? item.type : "expense",
        amount,
        currency: item.currency || "INR",
        description,
        merchant: item.merchant ?? null,
        category: item.category || "Other",
        subcategory: item.subcategory ?? undefined,
        paymentMethod: item.paymentMethod ?? "UPI",
        matchedAccountId: defaultAccountId,
        date: item.date || new Date().toISOString(),
        source: "voice",
        language: options?.languageHint || localParsed.detectedLanguage,
        confidence: 0.92,
        requiresConfirmation: Boolean(item.requiresConfirmation || missingFields.length > 0),
        clarificationNeeded: missingFields.length > 0,
        clarificationPrompt:
          missingFields.includes("amount")
            ? "Could not detect the amount cleanly — enter amount to save."
            : undefined,
        missingFields,
        rawSegment: transcript,
      };
    });

    return {
      items: mapped,
      provider: "gemini_live",
      source: live.source,
    };
  }

  return {
    items: localParsed.items,
    provider: "on_device_deterministic",
    source: "on_device",
  };
}

export interface ScannedReceiptResult {
  provider: AiProviderMode;
  source: GeminiConnectionSource;
  merchant: string | null;
  amount: number | null;
  date: string | null;
  category: string;
  paymentMethod: string | null;
  itemsSummary: string;
  suggestedTags: string[];
  confidence: number;
}

export async function scanReceiptWithGemini(
  imageBase64: string,
  mimeType: string,
  customCategories: CustomCategory[] = []
): Promise<ScannedReceiptResult | null> {
  const cleanB64 = (imageBase64 || "").replace(/^data:[^;]+;base64,/, "").trim();
  const normalizedMime = (mimeType || "image/jpeg").toLowerCase();
  if (!cleanB64 || !["image/jpeg", "image/png", "image/webp"].includes(normalizedMime)) {
    return null;
  }

  const allowedCategories = getAllCategories(customCategories).map((c) => c.name);
  const live = await invokeGeminiTask<{
    merchant?: string | null;
    amount?: number | null;
    date?: string | null;
    category?: string;
    paymentMethod?: string | null;
    itemsSummary?: string;
    suggestedTags?: string[];
    confidence?: number;
  }>(
    "receipt_scan",
    "Extract receipt merchant, total amount in INR, date, category, payment method, and brief item summary.",
    {
      allowedCategories,
      currency: "INR",
    },
    {
      imageBase64: cleanB64,
      imageMimeType: normalizedMime,
    }
  );

  if (!live?.data) return null;

  return {
    provider: "gemini_live",
    source: live.source,
    merchant: typeof live.data.merchant === "string" && live.data.merchant.trim() ? live.data.merchant.trim() : null,
    amount: typeof live.data.amount === "number" && Number.isFinite(live.data.amount) && live.data.amount > 0
      ? live.data.amount
      : null,
    date: typeof live.data.date === "string" && live.data.date.trim() ? live.data.date.trim() : null,
    category: typeof live.data.category === "string" && live.data.category.trim() ? live.data.category.trim() : "Other",
    paymentMethod:
      typeof live.data.paymentMethod === "string" && live.data.paymentMethod.trim()
        ? live.data.paymentMethod.trim()
        : null,
    itemsSummary:
      typeof live.data.itemsSummary === "string" && live.data.itemsSummary.trim()
        ? live.data.itemsSummary.trim()
        : "Receipt scanned with Gemini AI",
    suggestedTags: Array.isArray(live.data.suggestedTags)
      ? live.data.suggestedTags
          .map((t) => String(t).trim())
          .filter(Boolean)
          .map((t) => (t.startsWith("#") ? t : `#${t}`))
          .slice(0, 5)
      : [],
    confidence:
      typeof live.data.confidence === "number" && Number.isFinite(live.data.confidence)
        ? Math.max(0, Math.min(1, live.data.confidence))
        : 0.8,
  };
}
