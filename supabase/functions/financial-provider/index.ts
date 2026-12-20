// This gateway remains unavailable until an approved provider adapter and
// its server-side credentials are configured. It must never return a success
// response for a simulated bank connection.

import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { handleCorsPreflight, jsonResponse } from "../_shared/cors.ts";

serve(async (req) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  if (req.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed" }, 405);
  }

  try {
    const authorization = req.headers.get("Authorization");
    if (!authorization) return jsonResponse({ ok: false, error: "Unauthorized" }, 401);

    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    if (!url || !anonKey) return jsonResponse({ ok: false, error: "Server configuration missing" }, 500);

    const supabase = createClient(url, anonKey, {
      global: { headers: { Authorization: authorization } },
    });
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) return jsonResponse({ ok: false, error: "Unauthorized" }, 401);

    const body = await req.json().catch(() => null);
    if (!body || !["status", "disconnect", "sync"].includes(body.action)) {
      return jsonResponse({ ok: false, error: "Unsupported action" }, 400);
    }

    return jsonResponse(
      {
        ok: false,
        error: "Financial provider integration is not configured.",
      },
      503,
    );
  } catch {
    return jsonResponse({ ok: false, error: "Internal provider gateway error" }, 500);
  }
});
