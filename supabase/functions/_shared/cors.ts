// Allowed origins for CORS - only allow specific domains
const allowedOrigins = [
  "https://f357095c-1e2c-443b-b785-b26f4a02af1d.lovableproject.com",
  "https://id-preview--f357095c-1e2c-443b-b785-b26f4a02af1d.lovable.app",
  // Add production domain when deployed
];

export function getCorsHeaders(origin: string | null): Record<string, string> {
  // Check if origin is in allowed list
  const isAllowed = origin && allowedOrigins.some(allowed => 
    origin === allowed || origin.endsWith(".lovable.app") || origin.endsWith(".lovableproject.com")
  );

  return {
    "Access-Control-Allow-Origin": isAllowed ? origin : allowedOrigins[0],
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
  };
}

export function handleCorsPreflightRequest(req: Request): Response | null {
  if (req.method === "OPTIONS") {
    const origin = req.headers.get("origin");
    return new Response(null, { headers: getCorsHeaders(origin) });
  }
  return null;
}
