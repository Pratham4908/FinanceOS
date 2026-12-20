// Secure Google Gemini Interactions API Proxy Edge Function for FinanceOS 2.0.
// Keeps GEMINI_API_KEY strictly in Supabase backend secrets, verifies caller JWT,
// enforces per-user rate limits, validates schemas, and returns structured JSON.

import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { handleCorsPreflight, jsonResponse } from "../_shared/cors.ts";

type TaskType =
  | "health_check"
  | "copilot_qa"
  | "voice_parse"
  | "anomaly_and_budget_insights"
  | "nl_transaction_search"
  | "financial_report"
  | "receipt_scan";

const RATE_WINDOW_MS = 5 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 30;
const MAX_TEXT_BODY_BYTES = 32 * 1024;
const MAX_MULTIMODAL_BODY_BYTES = 6 * 1024 * 1024;
const INTERACTIONS_ENDPOINT = "https://generativelanguage.googleapis.com/v1/interactions";
const ALLOWED_MODELS = new Set([
  "gemini-4-hydrogen",
  "gemini-3.5-flash-lite",
  "gemini-4-neon",
  "gemini-4-carbon",
]);
const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const rateBuckets = new Map<string, number[]>();

function isRateLimited(userId: string): boolean {
  const now = Date.now();
  if (rateBuckets.size > 500) {
    for (const [key, list] of rateBuckets.entries()) {
      const fresh = list.filter((ts) => now - ts < RATE_WINDOW_MS);
      if (fresh.length === 0) rateBuckets.delete(key);
      else rateBuckets.set(key, fresh);
    }
  }
  const timestamps = (rateBuckets.get(userId) ?? []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    rateBuckets.set(userId, timestamps);
    return true;
  }
  timestamps.push(now);
  rateBuckets.set(userId, timestamps);
  return false;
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

function selectModel(task: TaskType, requested?: unknown): string {
  if (typeof requested === "string" && ALLOWED_MODELS.has(requested)) {
    return requested;
  }
  if (task === "nl_transaction_search" || task === "voice_parse" || task === "receipt_scan") {
    return "gemini-3.5-flash-lite";
  }
  return "gemini-4-hydrogen";
}

function buildSystemInstruction(task: TaskType): string {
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
    default:
      return baseGuardrails;
  }
}

function buildResponseSchema(task: TaskType): Record<string, unknown> {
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
    default:
      return { type: "object" };
  }
}

function extractInteractionOutputText(interaction: Record<string, unknown> | null): string | null {
  if (!interaction) return null;
  if (typeof interaction.output_text === "string" && interaction.output_text.trim()) {
    return interaction.output_text;
  }
  const steps = Array.isArray(interaction.steps) ? interaction.steps : [];
  for (let idx = steps.length - 1; idx >= 0; idx--) {
    const step = steps[idx] as Record<string, unknown> | undefined;
    if (step?.type !== "model_output") continue;
    const content = Array.isArray(step.content) ? step.content : [];
    const texts = content
      .map((part) => {
        const p = part as Record<string, unknown> | undefined;
        return p?.type === "text" && typeof p.text === "string" ? p.text : "";
      })
      .filter(Boolean);
    if (texts.length > 0) {
      return texts.join("");
    }
  }
  return null;
}

serve(async (req) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  if (req.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed" }, 405);
  }

  try {
    const auth = req.headers.get("Authorization");
    if (!auth) {
      return jsonResponse({ ok: false, error: "Unauthorized: Missing Authorization header" }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const geminiApiKey = Deno.env.get("GEMINI_API_KEY");

    if (!supabaseUrl || !anonKey) {
      return jsonResponse({ ok: false, error: "Supabase auth configuration missing" }, 500);
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: auth } },
    });
    const {
      data: { user },
      error: userError,
    } = await userClient.auth.getUser();

    if (userError || !user) {
      return jsonResponse({ ok: false, error: "Unauthorized: Invalid session" }, 401);
    }

    if (isRateLimited(user.id)) {
      return jsonResponse(
        { ok: false, code: "RATE_LIMITED", error: "Too many AI requests. Wait a moment and try again." },
        429,
      );
    }

    if (!geminiApiKey) {
      return jsonResponse(
        {
          ok: false,
          code: "GEMINI_NOT_CONFIGURED",
          error: "GEMINI_API_KEY secret is not configured in Supabase Edge Function secrets.",
        },
        503,
      );
    }

    const rawText = await req.text();
    const byteLength = new TextEncoder().encode(rawText).length;
    if (byteLength > MAX_MULTIMODAL_BODY_BYTES) {
      return jsonResponse({ ok: false, error: "Request payload too large" }, 413);
    }

    let body: {
      task?: TaskType;
      query?: string;
      model?: string;
      previousInteractionId?: string;
      imageBase64?: string;
      imageMimeType?: string;
      financialContext?: Record<string, unknown>;
    };
    try {
      body = JSON.parse(rawText);
    } catch {
      return jsonResponse({ ok: false, error: "Invalid JSON request body" }, 400);
    }

    const allowedTasks = new Set<TaskType>([
      "health_check",
      "copilot_qa",
      "voice_parse",
      "anomaly_and_budget_insights",
      "nl_transaction_search",
      "financial_report",
      "receipt_scan",
    ]);

    if (!body || !body.task || !allowedTasks.has(body.task)) {
      return jsonResponse({ ok: false, error: "Invalid task parameter" }, 400);
    }

    if (body.task !== "receipt_scan" && byteLength > MAX_TEXT_BODY_BYTES) {
      return jsonResponse({ ok: false, error: "Request payload too large" }, 413);
    }

    const model = selectModel(body.task, body.model);

    if (body.task === "health_check") {
      return jsonResponse({
        ok: true,
        provider: "gemini_live",
        model,
        data: { ready: true },
      });
    }

    const promptText = String(body.query ?? "").slice(0, 1600).trim();
    const contextPayload = JSON.stringify({
      query: promptText,
      financialContext: body.financialContext ?? {},
    });

    let input: unknown = contextPayload;
    if (body.task === "receipt_scan") {
      const mimeType = String(body.imageMimeType ?? "").toLowerCase();
      const base64Data = String(body.imageBase64 ?? "").trim();
      if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType) || !base64Data) {
        return jsonResponse({ ok: false, error: "Valid receipt image (JPEG, PNG, WebP) and base64 payload are required." }, 400);
      }
      input = [
        { type: "text", text: contextPayload },
        { type: "image", data: base64Data, mime_type: mimeType },
      ];
    }

    const interactionPayload: Record<string, unknown> = {
      model,
      system_instruction: buildSystemInstruction(body.task),
      input,
      store: body.task === "copilot_qa",
      generation_config: {
        temperature: 0.2,
        max_output_tokens: 1200,
      },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: buildResponseSchema(body.task),
      },
    };

    if (body.task === "copilot_qa" && typeof body.previousInteractionId === "string" && body.previousInteractionId.trim()) {
      interactionPayload.previous_interaction_id = body.previousInteractionId.trim();
    }

    const upstream = await fetch(INTERACTIONS_ENDPOINT, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": geminiApiKey,
      },
      body: JSON.stringify(interactionPayload),
    });

    if (!upstream.ok) {
      return jsonResponse(
        { ok: false, code: "UPSTREAM_ERROR", error: `Gemini Interactions API failed with status ${upstream.status}` },
        502,
      );
    }

    const upstreamJson = (await upstream.json().catch(() => null)) as Record<string, unknown> | null;
    const candidateText = extractInteractionOutputText(upstreamJson);
    if (!candidateText) {
      return jsonResponse(
        { ok: false, code: "INVALID_AI_RESPONSE", error: "Gemini returned an empty response." },
        502,
      );
    }

    let parsedData: unknown;
    try {
      parsedData = JSON.parse(stripJsonFences(candidateText));
    } catch {
      return jsonResponse(
        { ok: false, code: "INVALID_AI_RESPONSE", error: "Gemini returned malformed JSON." },
        502,
      );
    }

    return jsonResponse({
      ok: true,
      provider: "gemini_live",
      model,
      interactionId: typeof upstreamJson?.id === "string" ? upstreamJson.id : null,
      data: parsedData,
    });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Internal server error";
    return jsonResponse({ ok: false, error: message }, 500);
  }
});
