import { getCorsHeaders, handleCorsPreflightRequest } from "../_shared/cors.ts";
import { validateAuth, getAdminClient } from "../_shared/auth.ts";

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  const preflightResponse = handleCorsPreflightRequest(req);
  if (preflightResponse) return preflightResponse;

  try {
    // Require authentication
    const authResult = await validateAuth(req);
    if (!authResult.authenticated) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const userId = authResult.userId!;
    const { channelId } = await req.json();

    if (!channelId || typeof channelId !== "string") {
      return new Response(
        JSON.stringify({ error: "Channel ID required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const adminClient = getAdminClient();

    // Check if user has active subscription
    const now = new Date().toISOString();
    const { data: subscription } = await adminClient
      .from("subscriptions")
      .select("id")
      .eq("user_id", userId)
      .eq("status", "active")
      .eq("payment_status", "completed")
      .gt("expires_at", now)
      .limit(1)
      .maybeSingle();

    // Get channel info
    const { data: channel, error: channelError } = await adminClient
      .from("channels")
      .select("id, name, stream_url, is_active")
      .eq("id", channelId)
      .eq("is_active", true)
      .single();

    if (channelError || !channel) {
      return new Response(
        JSON.stringify({ error: "Channel not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (subscription) {
      // Full access for subscribers
      return new Response(
        JSON.stringify({ 
          stream_url: channel.stream_url, 
          isTrial: false 
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    } else {
      // Trial access - still return URL but mark as trial
      // The server confirms trial status; client enforces 10s limit
      return new Response(
        JSON.stringify({ 
          stream_url: channel.stream_url, 
          isTrial: true 
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

  } catch (error) {
    console.error("Error in get-stream-url:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
