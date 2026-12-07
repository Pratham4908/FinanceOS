// Secure Google Gemini Proxy Edge Function for FinanceOS 2.0.
// Keeps GEMINI_API_KEY strictly in Supabase backend secrets, verifies caller JWT,
// enforces per-user rate limits, minimizes financial context, and returns structured JSON.

import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

type TaskType =
  | "copilot_qa"
  | "voice_parse"
  | "anomaly_and_budget_insights"
  | "nl_transaction_search"
  | "financial_report";

const RATE_WINDOW_MS = 5 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 25;
const MAX_BODY_BYTES = 24 * 1024;
const rateBuckets = new Map<string, number[]>();

function isRateLimited(userId: string): boolean {
  const now = Date.now();
  const timestamps = (rateBuckets.get(userId) ?? []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    rateBuckets.set(userId, timestamps);
    return true;
  }
  timestamps.push(now);
  rateBuckets.set(userId, timestamps);
  return false;
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store",
    },
  });
}

function buildSystemInstruction(task: TaskType): string {
  const baseGuardrails =
    "You are FinanceOS 2.0 Copilot. Respond ONLY in valid JSON matching the requested schema. " +
    "Never invent figures, balances, returns, or transactions; cite ONLY values present in the user-provided financialContext. " +
    "For investment topics, include an informational disclaimer stating insights are informational only and do not predict or guarantee returns.";

  switch (task) {
    case "copilot_qa":
      return (
        baseGuardrails +
        ' Schema: { "summary": string, "metrics": [{ "label": string, "value": string, "color": "green"|"blue"|"gold"|"rose"|"purple" }], "recommendations": string[], "followUps": string[], "disclaimer": string }'
      );
    case "nl_transaction_search":
      return (
        baseGuardrails +
        ' Extract transaction search filter criteria from natural language. Schema: { "explanation": string, "filters": { "textQuery": string|null, "category": string|null, "paymentMethod": string|null, "type": "income"|"expense"|"transfer"|"refund"|null, "minAmount": number|null, "maxAmount": number|null, "dateFrom": string|null, "dateTo": string|null } }'
      );
    case "voice_parse":
      return (
        baseGuardrails +
        ' Extract spoken transaction(s) in English, Hindi, Hinglish, or Marathi. Schema: { "items": [{ "type": "expense"|"income"|"transfer", "amount": number|null, "currency": string, "description": string, "category": string, "subcategory": string|null, "merchant": string|null, "paymentMethod": string|null, "date": string, "requiresConfirmation": boolean }] }'
      );
    case "anomaly_and_budget_insights":
      return (
        baseGuardrails +
        ' Schema: { "anomalies": [{ "title": string, "detail": string, "severity": "info"|"warning"|"critical" }], "budgetRecommendations": string[], "recurringCandidates": string[], "disclaimer": string }'
      );
    case "financial_report":
      return (
        baseGuardrails +
        ' Schema: { "title": string, "highlights": string[], "risks": string[], "nextActions": string[], "disclaimer": string }'
      );
  }
}

serve(async (req) => {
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
        429
      );
    }

    if (!geminiApiKey) {
      return jsonResponse(
        {
          ok: false,
          code: "GEMINI_NOT_CONFIGURED",
          error: "GEMINI_API_KEY secret is not configured in Supabase Edge Function secrets.",
        },
        503
      );
    }

    const rawText = await req.text();
    if (rawText.length > MAX_BODY_BYTES) {
      return jsonResponse({ ok: false, error: "Request payload too large" }, 413);
    }

    const body = JSON.parse(rawText) as {
      task?: TaskType;
      query?: string;
      financialContext?: Record<string, unknown>;
    };

    const allowedTasks = new Set<TaskType>([
      "copilot_qa",
      "voice_parse",
      "anomaly_and_budget_insights",
      "nl_transaction_search",
      "financial_report",
    ]);

    if (!body.task || !allowedTasks.has(body.task)) {
      return jsonResponse({ ok: false, error: "Invalid task parameter" }, 400);
    }

    const promptText = String(body.query ?? "").slice(0, 1200).trim();
    const geminiEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiApiKey)}`;

    const upstream = await fetch(geminiEndpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: buildSystemInstruction(body.task) }],
        },
        contents: [
          {
            role: "user",
            parts: [
              {
                text: JSON.stringify({
                  query: promptText,
                  financialContext: body.financialContext ?? {},
                }),
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 1024,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!upstream.ok) {
      return jsonResponse(
        { ok: false, code: "UPSTREAM_ERROR", error: `Gemini API failed with status ${upstream.status}` },
        502
      );
    }

    const upstreamJson = await upstream.json();
    const candidateText = upstreamJson?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!candidateText || typeof candidateText !== "string") {
      return jsonResponse(
        { ok: false, code: "INVALID_AI_RESPONSE", error: "Gemini returned an empty response." },
        502
      );
    }

    const parsedData = JSON.parse(candidateText);
    return jsonResponse({
      ok: true,
      provider: "gemini_live",
      model: "gemini-2.5-flash",
      data: parsedData,
    });
  } catch (e: any) {
    return jsonResponse(
      { ok: false, error: e?.message || "Internal server error" },
      500
    );
  }
});
