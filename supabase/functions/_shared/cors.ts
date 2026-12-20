const DEFAULT_ALLOWED_ORIGINS = [
  "https://financeos-rust.vercel.app",
  "http://localhost:8081",
  "http://localhost:19006",
  "http://localhost:3000",
  "http://127.0.0.1:8081",
  "http://127.0.0.1:19006",
  "http://127.0.0.1:3000",
];

function getAllowedOrigins(): string[] {
  const configured = (typeof Deno !== "undefined" ? Deno.env.get("APP_ALLOWED_ORIGINS") : undefined) ?? "";
  const extra = configured
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  return Array.from(new Set([...DEFAULT_ALLOWED_ORIGINS, ...extra]));
}

export function buildCorsHeaders(req?: Request): Record<string, string> {
  const origin = req?.headers?.get("Origin")?.trim();
  const allowed = getAllowedOrigins();
  const headers: Record<string, string> = {
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };

  if (origin && allowed.includes(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  } else if (!origin) {
    // Non-browser native clients omit Origin; bind fallback to primary deployed web origin rather than wildcard '*'
    headers["Access-Control-Allow-Origin"] = allowed[0];
  }

  return headers;
}

export function handleCorsPreflight(req: Request): Response | null {
  if (req.method === "OPTIONS") {
    const origin = req.headers.get("Origin")?.trim();
    if (origin && !getAllowedOrigins().includes(origin)) {
      return new Response("Forbidden origin", { status: 403, headers: { "Vary": "Origin" } });
    }
    return new Response("ok", { status: 204, headers: buildCorsHeaders(req) });
  }
  return null;
}

export function jsonResponse(
  body: Record<string, unknown>,
  status = 200,
  req?: Request,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...buildCorsHeaders(req),
      "content-type": "application/json",
      "cache-control": "no-store",
    },
  });
}
