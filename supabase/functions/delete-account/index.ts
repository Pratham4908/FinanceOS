// Account deletion Edge Function.
// Validates JWT session, purges private storage files, and deletes the user and cascade data using the service role key.
// Never expose the service role key to the mobile or web client.

import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { handleCorsPreflight, jsonResponse } from "../_shared/cors.ts";

serve(async (req) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  if (req.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed" }, 405, req);
  }

  try {
    const auth = req.headers.get("Authorization");
    if (!auth) {
      return jsonResponse({ ok: false, error: "Unauthorized: Missing Authorization header" }, 401, req);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      return jsonResponse(
        { ok: false, error: "Server configuration unavailable" },
        500,
        req,
      );
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: auth } },
    });

    const {
      data: { user },
      error: userError,
    } = await userClient.auth.getUser();
    if (userError || !user) {
      return jsonResponse({ ok: false, error: "Unauthorized: Invalid or expired session" }, 401, req);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Best-effort purge of private uploaded files in 'finance-vault/<user_id>/*'
    try {
      const { data: objects } = await adminClient.storage.from("finance-vault").list(user.id, { limit: 1000 });
      if (Array.isArray(objects) && objects.length > 0) {
        const paths = objects
          .map((obj) => obj?.name)
          .filter((name): name is string => typeof name === "string" && name.length > 0)
          .map((name) => `${user.id}/${name}`);
        if (paths.length > 0) {
          await adminClient.storage.from("finance-vault").remove(paths);
        }
      }
    } catch {
      // Storage bucket may not exist yet on fresh staging installs; proceed with user deletion
    }

    // Revoke active sessions best-effort before user removal
    try {
      const bearer = auth.replace(/^Bearer\s+/i, "").trim();
      if (bearer && typeof adminClient.auth.admin.signOut === "function") {
        await adminClient.auth.admin.signOut(bearer, "global");
      }
    } catch {
      // Ignore if Auth admin signOut endpoint is unavailable in this runtime
    }

    // Delete user from auth.users (cascades to all user_id foreign keys in public tables)
    const { error: deleteError } = await adminClient.auth.admin.deleteUser(user.id);
    if (deleteError) {
      console.error("delete-account failed for user:", deleteError.message);
      return jsonResponse({ ok: false, error: "Failed to delete account. Please try again." }, 500, req);
    }

    return jsonResponse({ ok: true, userId: user.id }, 200, req);
  } catch (e: unknown) {
    console.error("delete-account unexpected error:", e instanceof Error ? e.message : String(e));
    return jsonResponse({ ok: false, error: "Internal server error" }, 500, req);
  }
});
