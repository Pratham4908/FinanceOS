// This gateway remains unavailable until an approved provider adapter and
// its server-side credentials are configured. It must never return a success
// response for a simulated bank connection.

import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

serve(async (req) => {
  try {
    const authorization = req.headers.get("Authorization");
    if (!authorization) return json({ error: "Unauthorized" }, 401);

    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    if (!url || !anonKey) return json({ error: "Server configuration missing" }, 500);

    const supabase = createClient(url, anonKey, {
      global: { headers: { Authorization: authorization } },
    });
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return json({ error: "Unauthorized" }, 401);

    const body = await req.json().catch(() => ({}));
    if (!body || !["status", "disconnect", "sync"].includes(body.action)) {
      return json({ error: "Unsupported action" }, 400);
    }

    return json({
      ok: false,
      error: "Financial provider integration is not configured.",
    }, 503);
  } catch {
    return json({ error: "Internal provider gateway error" }, 500);
  }
});
