// Server-side Vercel handler for FinanceOS Wealth Advisor, Executive Briefs, Insights, Voice & Receipt Scan.
// Uses environment variables AI_API_KEY / AI_PROJECT_NUMBER (never committed to source control).

const INTERACTIONS_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/interactions";
const MODELS = ["gemini-3.5-flash-lite", "gemini-4-hydrogen", "gemini-4-neon"] as const;
const MAX_TEXT_BYTES = 32 * 1024;
const MAX_MULTIMODAL_BYTES = 6 * 1024 * 1024;
const TOTAL_UPSTREAM_BUDGET_MS = 20_000;
const PER_MODEL_TIMEOUT_MS = 7_500;
const AUTH_VERIFY_TIMEOUT_MS = 4_500;
const ALLOWED_TASKS = new Set([
  "advisor_qa",
  "voice_parse",
  "anomaly_and_budget_insights",
  "nl_transaction_search",
  "financial_report",
  "receipt_scan",
]);
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

type RequestLike = {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  body?: unknown;
};

type ResponseLike = {
  status: (code: number) => ResponseLike;
  json: (payload: unknown) => void;
};

function extractText(interaction: Record<string, unknown> | null): string | null {
  if (!interaction) return null;
  if (typeof interaction.output_text === "string" && interaction.output_text.trim()) {
    return interaction.output_text;
  }
  const steps = Array.isArray(interaction.steps) ? interaction.steps : [];
  for (let i = steps.length - 1; i >= 0; i--) {
    const step = steps[i] as Record<string, unknown> | undefined;
    if (step?.type !== "model_output") continue;
    const content = Array.isArray(step.content) ? step.content : [];
    const text = content
      .map((part) => {
        const item = part as Record<string, unknown> | undefined;
        return item?.type === "text" && typeof item.text === "string" ? item.text : "";
      })
      .filter(Boolean)
      .join("");
    if (text.trim()) return text;
  }
  const outputs = Array.isArray(interaction.outputs) ? interaction.outputs : [];
  for (let i = outputs.length - 1; i >= 0; i--) {
    const out = outputs[i] as Record<string, unknown> | undefined;
    if (out?.type === "text" && typeof out.text === "string" && out.text.trim()) {
      return out.text;
    }
  }
  return null;
}

export default async function handler(req: RequestLike, res: ResponseLike) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const apiKey = (process.env.AI_API_KEY || process.env.GEMINI_API_KEY || "").trim();
  const projectNumber = (process.env.AI_PROJECT_NUMBER || process.env.GEMINI_PROJECT_ID || "").trim();
  if (!apiKey) {
    return res.status(503).json({ ok: false, error: "Advisor backend key not configured" });
  }

  let body: Record<string, unknown>;
  try {
    body =
      typeof req.body === "string"
        ? (JSON.parse(req.body) as Record<string, unknown>)
        : ((req.body as Record<string, unknown>) || {});
  } catch {
    return res.status(400).json({ ok: false, error: "Invalid JSON body" });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return res.status(400).json({ ok: false, error: "Invalid JSON object payload" });
  }

  const task = typeof body.task === "string" ? body.task : "";
  if (!ALLOWED_TASKS.has(task)) {
    return res.status(400).json({ ok: false, error: "Invalid task parameter" });
  }

  const serialized = JSON.stringify(body);
  const limit = task === "receipt_scan" ? MAX_MULTIMODAL_BYTES : MAX_TEXT_BYTES;
  if (Buffer.byteLength(serialized, "utf8") > limit) {
    return res.status(413).json({ ok: false, error: "Payload too large" });
  }

  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const supabaseAnon = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  const authHeaderRaw = req.headers?.authorization || req.headers?.Authorization;
  const authHeader = Array.isArray(authHeaderRaw) ? authHeaderRaw[0] : authHeaderRaw;

  if (supabaseUrl && supabaseAnon && authHeader) {
    const authController = new AbortController();
    const authTimer = setTimeout(() => authController.abort(), AUTH_VERIFY_TIMEOUT_MS);
    try {
      const authCheck = await fetch(`${supabaseUrl.replace(/\/$/, "")}/auth/v1/user`, {
        headers: {
          apikey: supabaseAnon,
          Authorization: authHeader,
        },
        signal: authController.signal,
      });
      if (!authCheck.ok) {
        return res.status(401).json({ ok: false, error: "Invalid authentication session" });
      }
    } catch {
      return res.status(502).json({ ok: false, error: "Could not verify authentication session" });
    } finally {
      clearTimeout(authTimer);
    }
  }

  const payload = body.payload as Record<string, unknown> | undefined;
  if (!payload || typeof payload !== "object") {
    return res.status(400).json({ ok: false, error: "Missing payload" });
  }

  if (task === "receipt_scan") {
    const mime = String(body.imageMimeType || "").toLowerCase();
    const b64 = String(body.imageBase64 || "").trim();
    if (!ALLOWED_MIME.has(mime) || !b64) {
      return res.status(400).json({ ok: false, error: "Valid receipt image payload required" });
    }
  }

  const overallDeadline = Date.now() + TOTAL_UPSTREAM_BUDGET_MS;

  for (const model of MODELS) {
    const remainingMs = overallDeadline - Date.now();
    if (remainingMs < 1_500) break;
    const attemptTimeoutMs = Math.min(PER_MODEL_TIMEOUT_MS, remainingMs);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), attemptTimeoutMs);
    try {
      const headers: Record<string, string> = {
        "content-type": "application/json",
        "x-goog-api-key": apiKey,
        "api-revision": "2026-05-20",
      };
      if (projectNumber) headers["x-goog-user-project"] = projectNumber;

      const upstream = await fetch(INTERACTIONS_ENDPOINT, {
        method: "POST",
        headers,
        body: JSON.stringify({ ...payload, model }),
        signal: controller.signal,
      });

      if (upstream.status === 429 || upstream.status === 404 || upstream.status === 503 || upstream.status === 504) {
        continue;
      }
      if (!upstream.ok) {
        return res.status(502).json({ ok: false, error: `Upstream service returned ${upstream.status}` });
      }

      const interaction = (await upstream.json()) as Record<string, unknown>;
      const text = extractText(interaction);
      if (!text) continue;

      const clean = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
      let parsed: unknown;
      try {
        parsed = JSON.parse(clean);
      } catch {
        if (task === "advisor_qa" && clean) {
          parsed = { summary: clean, recommendations: [], followUps: [] };
        } else {
          continue;
        }
      }
      return res.status(200).json({
        ok: true,
        model,
        interactionId: typeof interaction.id === "string" ? interaction.id : null,
        data: parsed,
      });
    } catch {
      // Retry next fallback model
    } finally {
      clearTimeout(timer);
    }
  }

  return res.status(502).json({ ok: false, error: "Advisor service temporarily unavailable" });
}
