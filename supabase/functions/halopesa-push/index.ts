import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { getCorsHeaders, handleCorsPreflightRequest } from "../_shared/cors.ts";
import { validateTanzanianPhone, validateAmount, validateUUID } from "../_shared/validation.ts";
import { validateAuth, getAdminClient } from "../_shared/auth.ts";
import { checkRateLimit, rateLimitExceeded } from "../_shared/rate-limit.ts";

interface PaymentRequest {
  phone_number: string;
  amount: number;
  payment_method: string;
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

    // Rate limiting: 5 payment requests per 10 minutes per user
    const rateLimit = await checkRateLimit(userId, "halopesa-push", 5, 10);
    if (!rateLimit.allowed) {
      console.log(`Rate limit exceeded for user ${userId} on halopesa-push`);
      return rateLimitExceeded(corsHeaders);
    }

    const { phone_number, amount, payment_method, package_id }: PaymentRequest = await req.json();

    console.log(`Processing payment request for user ${userId}, amount: ${amount}`);

    // Validate phone number
    const phoneValidation = validateTanzanianPhone(phone_number);
    if (!phoneValidation.valid) {
      return new Response(
        JSON.stringify({ success: false, error: phoneValidation.error }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Validate amount
    const amountValidation = validateAmount(amount);
    if (!amountValidation.valid) {
      return new Response(
        JSON.stringify({ success: false, error: amountValidation.error }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Validate package_id
    const packageValidation = validateUUID(package_id, "Package ID");
    if (!packageValidation.valid) {
      return new Response(
        JSON.stringify({ success: false, error: packageValidation.error }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Validate payment method
    const validMethods = ["halopesa", "mpesa", "tigopesa", "airtel"];
    if (!payment_method || !validMethods.includes(payment_method.toLowerCase())) {
      return new Response(
        JSON.stringify({ success: false, error: "Njia ya malipo si sahihi" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const adminClient = getAdminClient();

    // Verify package exists
    const { data: packageData, error: pkgError } = await adminClient
      .from("packages")
      .select("id, price")
      .eq("id", package_id)
      .single();

    if (pkgError || !packageData) {
      return new Response(
        JSON.stringify({ success: false, error: "Package haijapatikana" }),
        { status: 404, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Verify amount matches package price
    if (packageData.price !== amount) {
      return new Response(
        JSON.stringify({ success: false, error: "Kiasi cha malipo hakifanani na bei ya package" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Create transaction record
    const transactionRef = `TXN${Date.now()}${Math.random().toString(36).substring(7).toUpperCase()}`;
    
    const { data: transaction, error: txError } = await adminClient
      .from("payment_transactions")
      .insert({
        user_id: userId,
        phone_number: phoneValidation.cleaned,
        amount,
        payment_method: payment_method.toLowerCase(),
        status: "pending",
        transaction_ref: transactionRef,
      })
      .select()
      .single();

    if (txError || !transaction) {
      console.error("Error creating transaction:", txError);
      return new Response(
        JSON.stringify({ success: false, error: "Imeshindwa kutengeneza muamala" }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Simulate USSD push - In real implementation, this would call Halopesa/M-Pesa API
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Simulate balance check - random outcome for demo
    const randomBalance = Math.floor(Math.random() * 10000);
    const hasEnoughBalance = randomBalance >= amount;

    if (!hasEnoughBalance) {
      // Update transaction as failed due to insufficient balance
      await adminClient
        .from("payment_transactions")
        .update({
          status: "insufficient_balance",
          error_message: `Salio lako ni TZS ${randomBalance.toLocaleString()}, unahitaji TZS ${amount.toLocaleString()}`,
        })
        .eq("id", transaction.id);

      console.log(`Insufficient balance for user ${userId}: ${randomBalance} < ${amount}`);

      return new Response(
        JSON.stringify({
          success: false,
          status: "insufficient_balance",
          transaction_id: transaction.id,
          message: `Salio haitoshi. Una TZS ${randomBalance.toLocaleString()}, unahitaji TZS ${amount.toLocaleString()}`,
        }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // USSD push sent successfully - waiting for PIN confirmation
    await adminClient
      .from("payment_transactions")
      .update({ status: "awaiting_pin" })
      .eq("id", transaction.id);

    // Mask phone number for display
    const maskedPhone = phoneValidation.cleaned.slice(0, -3) + "***";

    console.log(`USSD push sent to ${maskedPhone}, awaiting PIN confirmation`);

    return new Response(
      JSON.stringify({
        success: true,
        status: "awaiting_pin",
        transaction_id: transaction.id,
        transaction_ref: transactionRef,
        message: `Ujumbe umetumwa kwenye simu yako ${maskedPhone}! Ingiza PIN yako ya mobile money kwenye simu kuthibitisha malipo.`,
      }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );

  } catch (error) {
    console.error("Error processing payment:", error);
    const errorMessage = error instanceof Error ? error.message : "Kuna tatizo. Jaribu tena.";
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
});
