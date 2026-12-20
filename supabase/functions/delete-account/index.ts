// Account deletion Edge Function.
// Validates JWT session and deletes the user and associated cascade data using the service role key.
// Never expose the service role key to the mobile client.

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
    const auth = req.headers.get("Authorization");
    if (!auth) {
      return jsonResponse({ ok: false, error: "Unauthorized: Missing Authorization header" }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      return jsonResponse(
        { ok: false, error: "Server configuration missing required environment keys" },
        500,
      );
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: auth } },
    });

    const {
      data: { user },
      error: userError,
    } = await userClient.auth.getUser();
    if (userError || !user) {
      return jsonResponse({ ok: false, error: "Unauthorized: Invalid or expired session" }, 401);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    // Delete user from auth.users (cascades to all user_id foreign keys in public tables)
    const { error: deleteError } = await adminClient.auth.admin.deleteUser(user.id);
    if (deleteError) {
      return jsonResponse({ ok: false, error: deleteError.message }, 500);
    }

    return jsonResponse({ ok: true, userId: user.id });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Internal server error";
    return jsonResponse({ ok: false, error: message }, 500);
  }
});
