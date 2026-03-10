import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { getCorsHeaders, handleCorsPreflightRequest } from "../_shared/cors.ts";
import { validateAuth, getAdminClient } from "../_shared/auth.ts";
import { checkRateLimit, rateLimitExceeded } from "../_shared/rate-limit.ts";

// Server-side subscription check - authoritative source of truth
serve(async (req: Request): Promise<Response> => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  // Handle CORS preflight
  const preflightResponse = handleCorsPreflightRequest(req);
  if (preflightResponse) return preflightResponse;

  try {
    // Validate authentication
    const authResult = await validateAuth(req);
    if (!authResult.authenticated) {
      return new Response(
        JSON.stringify({ 
          hasActiveSubscription: false, 
          error: authResult.error 
        }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const userId = authResult.userId!;

    // Rate limiting: 60 requests per 5 minutes per user (allows reasonable polling)
    const rateLimit = await checkRateLimit(userId, "check-subscription", 60, 5);
    if (!rateLimit.allowed) {
      console.log(`Rate limit exceeded for user ${userId} on check-subscription`);
      return rateLimitExceeded(corsHeaders);
    }

    const adminClient = getAdminClient();
    const now = new Date().toISOString();

    // Check for active subscription server-side
    const { data: subscription, error } = await adminClient
      .from("subscriptions")
      .select("id, expires_at, status, package_id, packages(name)")
      .eq("user_id", userId)
      .eq("status", "active")
      .eq("payment_status", "completed")
      .gt("expires_at", now)
      .order("expires_at", { ascending: false })
      .limit(1)
      .single();

    if (error || !subscription) {
      // Also deactivate any expired subscriptions
      await adminClient
        .from("subscriptions")
        .update({ status: "expired" })
        .eq("user_id", userId)
        .eq("status", "active")
        .lt("expires_at", now);

      return new Response(
        JSON.stringify({
          hasActiveSubscription: false,
          message: "Hakuna usajili unaofanya kazi",
        }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    return new Response(
      JSON.stringify({
        hasActiveSubscription: true,
        subscription: {
          id: subscription.id,
          expires_at: subscription.expires_at,
          package_name: (subscription.packages as any)?.name,
        },
      }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );

  } catch (error) {
    console.error("Error checking subscription:", error);
    return new Response(
      JSON.stringify({ 
        hasActiveSubscription: false, 
        error: "Kuna tatizo. Jaribu tena." 
      }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
});
