import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const BASE_CORS_HEADERS = {
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-supabase-api-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};
const ALLOWED_ORIGINS = new Set([
  "https://mincoreaistudio.samugithub.workers.dev",
  "https://feature-mindcore-next-phase-mincoreaistudio.samugithub.workers.dev",
  "http://localhost:5500",
  "http://127.0.0.1:5500",
]);
function corsHeadersFor(request: Request): Record<string,string> {
  const headers: Record<string,string> = {...BASE_CORS_HEADERS,"Vary":"Origin"};
  const origin=request.headers.get("Origin")||"";
  const preview=/^https:\/\/[a-f0-9]{8}-mincoreaistudio\.samugithub\.workers\.dev$/i.test(origin);
  if(origin&&(ALLOWED_ORIGINS.has(origin)||preview))headers["Access-Control-Allow-Origin"]=origin;
  return headers;
}
function reply(body: Record<string, unknown>, status = 200, request?: Request) {
  return new Response(JSON.stringify(body), { status, headers: request?corsHeadersFor(request):BASE_CORS_HEADERS });
}

function parseKeyMap(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed.default === "string" && parsed.default ? parsed.default : null;
  } catch {
    return null;
  }
}

Deno.serve(async (request: Request) => {
  const respond=(body:Record<string,unknown>,status=200)=>reply(body,status,request);
  if (request.method === "OPTIONS") return new Response(null, { status:204, headers:corsHeadersFor(request) });
  if (request.method !== "POST") return respond({ error: "method_not_allowed" }, 405);

  let input: { userNumber?: unknown; email?: unknown; password?: unknown; captchaToken?: unknown };
  try {
    input = await request.json();
  } catch {
    return respond({ error: "invalid_request" }, 400);
  }

  const identifier = String(input.userNumber ?? input.email ?? "").trim();
  const password = typeof input.password === "string" ? input.password : "";
  const captchaToken = typeof input.captchaToken === "string" ? input.captchaToken : "";
  const isAccountNumber = /^[0-9]{8,18}$/.test(identifier);
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(identifier) && identifier.length <= 254;

  if ((!isAccountNumber && !isEmail) || password.length < 8 || password.length > 256 || captchaToken.length < 20 || captchaToken.length > 4096) {
    return respond({ error: "invalid_credentials", message: "Número, correo, contraseña o verificación no válidos." }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const secretKey = parseKeyMap(Deno.env.get("SUPABASE_SECRET_KEYS")) ??
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? null;
  const publishableKey = parseKeyMap(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")) ??
    Deno.env.get("SUPABASE_ANON_KEY") ?? null;

  if (!supabaseUrl || !secretKey || !publishableKey) {
    return respond({ error: "server_not_configured", message: "El servicio de autenticación aún no está configurado." }, 503);
  }

  const admin = createClient(supabaseUrl, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const authClient = createClient(supabaseUrl, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Resolve account numbers privately. For first-time access, allow the user's own
  // registered email so they can sign in after confirming it and discover their number.
  let email: string | null = null;
  if (isAccountNumber) {
    const { data: profile } = await admin
      .from("profiles")
      .select("id")
      .eq("user_number", identifier)
      .maybeSingle();

    if (profile?.id) {
      const { data: authUser } = await admin.auth.admin.getUserById(profile.id);
      email = authUser?.user?.email ?? null;
    }
  } else if (isEmail) {
    email = identifier.toLowerCase();
  }

  // Always call Auth, even for an unknown number or email, so invalid identifiers
  // and wrong passwords receive the same public response and participate in Auth rate limits.
  const emailForAuth = email ?? `mindcore-${crypto.randomUUID()}@invalid.example`;
  const { data, error } = await authClient.auth.signInWithPassword({
    email: emailForAuth,
    password,
    options: { captchaToken },
  });

  if (error || !email || !data.session) {
    return respond({
      error: "invalid_credentials",
      message: "El número o la contraseña no son válidos, o falta confirmar el correo.",
    }, 401);
  }

  return respond({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
    token_type: data.session.token_type,
    expires_in: data.session.expires_in,
    expires_at: data.session.expires_at,
  });
});
