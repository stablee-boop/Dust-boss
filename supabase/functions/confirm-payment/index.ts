import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { getCorsHeaders, handleCorsPreflightRequest } from "../_shared/cors.ts";
import { validateUUID } from "../_shared/validation.ts";
import { validateAuth, getAdminClient } from "../_shared/auth.ts";
import { checkRateLimit, rateLimitExceeded } from "../_shared/rate-limit.ts";

interface ConfirmRequest {
  transaction_id: string;
  package_id: string;
}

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
        JSON.stringify({ success: false, error: authResult.error }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const userId = authResult.userId!;

    // Rate limiting: 10 confirmation attempts per 10 minutes per user
    const rateLimit = await checkRateLimit(userId, "confirm-payment", 10, 10);
    if (!rateLimit.allowed) {
      console.log(`Rate limit exceeded for user ${userId} on confirm-payment`);
      return rateLimitExceeded(corsHeaders);
    }

    const { transaction_id, package_id }: ConfirmRequest = await req.json();

    console.log(`Confirming payment for transaction ${transaction_id}`);

    // Validate transaction_id
    const txValidation = validateUUID(transaction_id, "Transaction ID");
    if (!txValidation.valid) {
      return new Response(
        JSON.stringify({ success: false, error: txValidation.error }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Validate package_id
    const pkgValidation = validateUUID(package_id, "Package ID");
    if (!pkgValidation.valid) {
      return new Response(
        JSON.stringify({ success: false, error: pkgValidation.error }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const adminClient = getAdminClient();

    // Get transaction
    const { data: transaction, error: txError } = await adminClient
      .from("payment_transactions")
      .select("*")
      .eq("id", transaction_id)
      .eq("user_id", userId)  // Ensure user owns this transaction
      .single();

    if (txError || !transaction) {
      console.error("Transaction not found or not owned by user");
      return new Response(
        JSON.stringify({ success: false, error: "Muamala haujapatikana" }),
        { status: 404, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    if (transaction.status !== "awaiting_pin") {
      return new Response(
        JSON.stringify({ success: false, error: "Muamala huu hauwezi kuthibitishwa" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Simulate waiting for external payment confirmation
    // In real implementation, this would be a webhook from the payment provider
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Simulate successful payment (90% success rate for demo)
    // In production, this would be based on actual payment provider callback
    const isSuccessful = Math.random() > 0.1;

    if (!isSuccessful) {
      await adminClient
        .from("payment_transactions")
        .update({
          status: "failed",
          error_message: "Malipo yameshindikana. Jaribu tena.",
        })
        .eq("id", transaction_id);

      return new Response(
        JSON.stringify({ success: false, error: "Malipo yameshindikana. Jaribu tena." }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Get package details for subscription duration
    const { data: packageData, error: pkgError } = await adminClient
      .from("packages")
      .select("*")
      .eq("id", package_id)
      .single();

    if (pkgError || !packageData) {
      return new Response(
        JSON.stringify({ success: false, error: "Package haijapatikana" }),
        { status: 404, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Calculate expiry date on server side
    const now = new Date();
    const expiresAt = new Date(now);
    expiresAt.setDate(expiresAt.getDate() + packageData.duration_days);

    // Create subscription (server-side - authoritative)
    const { error: subError } = await adminClient
      .from("subscriptions")
      .insert({
        user_id: userId,
        package_id,
        phone_number: transaction.phone_number,
        payment_method: transaction.payment_method,
        amount: transaction.amount,
        status: "active",
        payment_status: "completed",
        transaction_id: transaction.transaction_ref,
        started_at: now.toISOString(),
        expires_at: expiresAt.toISOString(),
      });

    if (subError) {
      console.error("Error creating subscription:", subError);
      return new Response(
        JSON.stringify({ success: false, error: "Imeshindwa kutengeneza usajili" }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Update transaction as completed
    await adminClient
      .from("payment_transactions")
      .update({
        status: "completed",
        completed_at: now.toISOString(),
      })
      .eq("id", transaction_id);

    console.log(`Payment confirmed for transaction ${transaction_id}, subscription created until ${expiresAt.toISOString()}`);

    return new Response(
      JSON.stringify({
        success: true,
        message: `Malipo yamefanikiwa! Chaneli zimefunguliwa kwa siku ${packageData.duration_days}.`,
        expires_at: expiresAt.toISOString(),
        duration_days: packageData.duration_days,
      }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );

  } catch (error) {
    console.error("Error confirming payment:", error);
    const errorMessage = error instanceof Error ? error.message : "Kuna tatizo. Jaribu tena.";
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
});
