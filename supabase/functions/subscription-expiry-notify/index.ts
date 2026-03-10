import { getCorsHeaders, handleCorsPreflightRequest } from "../_shared/cors.ts";
import { validateAuth, getAdminClient } from "../_shared/auth.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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
        JSON.stringify({ success: false, error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Require admin role
    const adminClient = getAdminClient();
    const { data: roleData } = await adminClient
      .from("user_roles")
      .select("role")
      .eq("user_id", authResult.userId!)
      .eq("role", "admin")
      .maybeSingle();

    if (!roleData) {
      return new Response(
        JSON.stringify({ success: false, error: "Admin access required" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Admin verified. Checking for expiring subscriptions...");

    const now = new Date();
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    
    const { data: expiringSubscriptions, error: fetchError } = await adminClient
      .from("subscriptions")
      .select("*, packages(name)")
      .eq("status", "active")
      .lte("expires_at", tomorrow.toISOString())
      .order("expires_at", { ascending: true });

    if (fetchError) {
      console.error("Error fetching subscriptions:", fetchError);
      throw fetchError;
    }

    console.log(`Found ${expiringSubscriptions?.length || 0} expiring subscriptions`);

    const notifications: Array<{
      phone: string;
      package_name: string;
      expires_at: string;
      status: "expiring_soon" | "expired";
    }> = [];

    for (const sub of expiringSubscriptions || []) {
      const expiresAt = new Date(sub.expires_at);
      const isExpired = expiresAt < now;
      
      const maskedPhone = sub.phone_number?.replace(/(\d{6})(\d+)/, "$1****");
      
      notifications.push({
        phone: sub.phone_number,
        package_name: sub.packages?.name || "Unknown",
        expires_at: sub.expires_at,
        status: isExpired ? "expired" : "expiring_soon",
      });

      console.log(`Notification: ${maskedPhone} - ${sub.packages?.name} - ${isExpired ? "EXPIRED" : "Expiring soon"}`);

      if (isExpired) {
        await adminClient
          .from("subscriptions")
          .update({ status: "expired" })
          .eq("id", sub.id);
        
        console.log(`Marked subscription ${sub.id} as expired`);
      }
    }

    const whatsappMessages = notifications.map(n => {
      const status = n.status === "expired" ? "imeisha" : "inaisha leo/kesho";
      const message = encodeURIComponent(
        `Habari! Subscription yako ya ${n.package_name} ${status}.\n\nLipia sasa kupitia 0626941821 (Tumaini Joseph) ili kuendelea kutazama chaneli zote.\n\nBaada ya malipo, tuma screenshot WhatsApp hapa ili upate token mpya.`
      );
      return {
        phone: n.phone,
        whatsapp_link: `https://wa.me/${n.phone}?text=${message}`,
        status: n.status,
        package_name: n.package_name,
        expires_at: n.expires_at,
      };
    });

    return new Response(
      JSON.stringify({
        success: true,
        message: `Processed ${notifications.length} subscriptions`,
        notifications: whatsappMessages,
        summary: {
          total: notifications.length,
          expired: notifications.filter(n => n.status === "expired").length,
          expiring_soon: notifications.filter(n => n.status === "expiring_soon").length,
        },
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error: unknown) {
    console.error("Error in subscription-expiry-notify:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ success: false, error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
