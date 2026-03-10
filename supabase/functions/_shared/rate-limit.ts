import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

interface RateLimitResult {
  allowed: boolean;
  remaining?: number;
  error?: string;
}

// Check rate limit using database function
export async function checkRateLimit(
  userId: string,
  endpoint: string,
  maxRequests: number = 10,
  windowMinutes: number = 5
): Promise<RateLimitResult> {
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  
  const supabase = createClient(supabaseUrl, supabaseKey);

  try {
    const { data, error } = await supabase.rpc("check_and_update_rate_limit", {
      _user_id: userId,
      _endpoint: endpoint,
      _max_requests: maxRequests,
      _window_minutes: windowMinutes,
    });

    if (error) {
      console.error("Rate limit check error:", error);
      // Allow request on error to avoid blocking legitimate users
      return { allowed: true };
    }

    return { allowed: data === true };
  } catch (err) {
    console.error("Rate limit exception:", err);
    return { allowed: true };
  }
}

// Create rate limit exceeded response
export function rateLimitExceeded(corsHeaders: Record<string, string>): Response {
  return new Response(
    JSON.stringify({
      success: false,
      error: "Maombi mengi sana. Jaribu tena baadaye.",
    }),
    {
      status: 429,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    }
  );
}
