import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get auth header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ success: false, error: "Haujaingia. Tafadhali ingia kwanza." }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const adminClient = createClient(supabaseUrl, supabaseKey);

    // Verify user
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user) {
      console.error("Auth error:", userError);
      return new Response(
        JSON.stringify({ success: false, error: "Haujaingia. Tafadhali ingia kwanza." }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get token from request
    const { token } = await req.json();
    if (!token) {
      return new Response(
        JSON.stringify({ success: false, error: "Token haijatolewa" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const cleanToken = token.trim().toUpperCase();
    console.log(`Activating token: ${cleanToken} for user: ${user.id}`);

    // Find the token
    const { data: tokenData, error: tokenError } = await adminClient
      .from("activation_tokens")
      .select("*, packages(name, duration_days)")
      .eq("token", cleanToken)
      .single();

    if (tokenError || !tokenData) {
      console.error("Token not found:", tokenError);
      return new Response(
        JSON.stringify({ success: false, error: "Token si sahihi au haipo." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check if already used
    if (tokenData.is_used) {
      return new Response(
        JSON.stringify({ success: false, error: "Token hii imekwisha kutumika." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check if expired
    const now = new Date();
    const expiresAt = new Date(tokenData.expires_at);
    if (now > expiresAt) {
      return new Response(
        JSON.stringify({ success: false, error: "Token hii imekwisha muda wake." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Calculate subscription dates
    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + (tokenData.packages?.duration_days || 30));

    // Create subscription
    const { data: subscription, error: subError } = await adminClient
      .from("subscriptions")
      .insert({
        user_id: user.id,
        package_id: tokenData.package_id,
        amount: 0, // Paid via manual payment
        started_at: startDate.toISOString(),
        expires_at: endDate.toISOString(),
        status: "active",
        payment_status: "completed",
        phone_number: tokenData.phone_number,
        payment_method: "token",
        transaction_id: tokenData.token,
      })
      .select()
      .single();

    if (subError) {
      console.error("Subscription error:", subError);
      return new Response(
        JSON.stringify({ success: false, error: "Imeshindikana kuactivate. Jaribu tena." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Mark token as used
    await adminClient
      .from("activation_tokens")
      .update({
        is_used: true,
        used_at: new Date().toISOString(),
        user_id: user.id,
      })
      .eq("id", tokenData.id);

    console.log(`Token activated successfully for user: ${user.id}`);

    return new Response(
      JSON.stringify({
        success: true,
        message: `Package ya ${tokenData.packages?.name} imeactivated! Siku ${tokenData.packages?.duration_days}.`,
        subscription_id: subscription.id,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Unexpected error:", error);
    return new Response(
      JSON.stringify({ success: false, error: "Kuna tatizo. Jaribu tena baadaye." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
