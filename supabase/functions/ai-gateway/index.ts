import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

type Provider = "gemini" | "groq" | "openrouter";
type ChatMessage = { role: "user" | "assistant"; content: string };

const MODELS: Record<string, { provider: Provider; model: string }> = {
  "gemini-4-hydrogen": { provider: "gemini", model: "gemini-4-hydrogen" },
  "gemini-3.8-flash": { provider: "gemini", model: "gemini-3.8-flash" },
  "gemini-3.5-flash-lite": { provider: "gemini", model: "gemini-3.5-flash-lite" },
  "openai/gpt-oss-20b": { provider: "groq", model: "openai/gpt-oss-20b" },
  "openai/gpt-oss-120b": { provider: "groq", model: "openai/gpt-oss-120b" },
  "qwen/qwen3.8-27b": { provider: "groq", model: "qwen/qwen3.8-27b" },
  "z-ai/glm-5.3:free": { provider: "openrouter", model: "z-ai/glm-5.3:free" },
  "nvidia/nemotron-3-ultra-550b-a55b:free": {
    provider: "openrouter",
    model: "nvidia/nemotron-3-ultra-550b-a55b:free",
  },
  "nvidia/nemotron-3.5-super-vl:free": {
    provider: "openrouter",
    model: "nvidia/nemotron-3.5-super-vl:free",
  },
  "deepseek/deepseek-v4-flash:free": {
    provider: "openrouter",
    model: "deepseek/deepseek-v4-flash:free",
  },
};

const MAX_MESSAGES = 20;
const MAX_MESSAGE_CHARS = 12_000;
const MAX_TOTAL_CHARS = 40_000;
const MAX_OUTPUT_TOKENS = 1_200;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};

function json(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

function validateMessages(value: unknown): ChatMessage[] | null {
  if (!Array.isArray(value) || value.length < 1 || value.length > MAX_MESSAGES) {
    return null;
  }

  const messages: ChatMessage[] = [];
  let totalChars = 0;

  for (const item of value) {
    if (!item || typeof item !== "object") return null;
    const candidate = item as { role?: unknown; content?: unknown };
    if (
      (candidate.role !== "user" && candidate.role !== "assistant") ||
      typeof candidate.content !== "string"
    ) return null;

    const content = candidate.content.trim();
    if (!content || content.length > MAX_MESSAGE_CHARS) return null;
    totalChars += content.length;
    if (totalChars > MAX_TOTAL_CHARS) return null;

    messages.push({ role: candidate.role, content });
  }

  return messages;
}

async function verifyUser(request: Request): Promise<boolean> {
  const authorization = request.headers.get("Authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) return false;

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const publishableKeysRaw = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
  if (!supabaseUrl || !publishableKeysRaw) return false;

  try {
    const keys = JSON.parse(publishableKeysRaw);
    const publishableKey = keys.default;
    if (typeof publishableKey !== "string" || !publishableKey) return false;

    const supabase = createClient(supabaseUrl, publishableKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await supabase.auth.getUser(token);
    return !error && Boolean(data.user);
  } catch {
    return false;
  }
}

async function callGemini(
  model: string,
  messages: ChatMessage[],
  apiKey: string,
): Promise<string> {
  const contents = messages.map((message) => ({
    role: message.role === "assistant" ? "model" : "user",
    parts: [{ text: message.content }],
  }));

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents,
        generationConfig: { maxOutputTokens: MAX_OUTPUT_TOKENS },
      }),
    },
  );

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`Google AI Studio respondió con estado ${response.status}.`);
  }

  const parts = payload?.candidates?.[0]?.content?.parts;
  const text = Array.isArray(parts)
    ? parts.map((part: { text?: unknown }) => typeof part.text === "string" ? part.text : "").join("")
    : "";
  if (!text.trim()) throw new Error("Google AI Studio devolvió una respuesta vacía.");
  return text;
}

async function callChatCompletions(
  provider: "groq" | "openrouter",
  model: string,
  messages: ChatMessage[],
  apiKey: string,
): Promise<string> {
  const endpoint = provider === "groq"
    ? "https://api.groq.com/openai/v1/chat/completions"
    : "https://openrouter.ai/api/v1/chat/completions";

  const siteUrl = Deno.env.get("MINDCORE_SITE_URL");
  const headers: Record<string, string> = {
    "Authorization": `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  };
  if (provider === "openrouter") {
    headers["X-Title"] = "MindCore AI Programming";
    if (siteUrl) headers["HTTP-Referer"] = siteUrl;
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model,
      messages,
      max_tokens: MAX_OUTPUT_TOKENS,
      stream: false,
    }),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`${provider === "groq" ? "Groq" : "OpenRouter"} respondió con estado ${response.status}.`);
  }

  const content = payload?.choices?.[0]?.message?.content;
  const text = typeof content === "string"
    ? content
    : Array.isArray(content)
    ? content.map((part: { text?: unknown }) => typeof part.text === "string" ? part.text : "").join("")
    : "";
  if (!text.trim()) throw new Error(`${provider === "groq" ? "Groq" : "OpenRouter"} devolvió una respuesta vacía.`);
  return text;
}

Deno.serve(async (request: Request): Promise<Response> => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  // Deploy with verify_jwt=true. We also validate the user session before
  // forwarding any prompt to an external model provider.
  if (!await verifyUser(request)) {
    return json({ error: "unauthorized", message: "Inicia sesión para usar el asistente." }, 401);
  }

  let body: { model?: unknown; messages?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid_json" }, 400);
  }

  const requestedModel = typeof body.model === "string" ? body.model : "";
  const selected = MODELS[requestedModel];
  if (!selected) {
    return json({
      error: "model_not_allowed",
      message: "El modelo solicitado no está habilitado o su ID todavía no está verificado.",
    }, 400);
  }

  const messages = validateMessages(body.messages);
  if (!messages) {
    return json({
      error: "invalid_messages",
      message: "Envía entre 1 y 20 mensajes de texto. Cada mensaje admite hasta 12,000 caracteres y el total hasta 40,000.",
    }, 400);
  }

  const secretName = selected.provider === "gemini"
    ? "GEMINI_API_KEY"
    : selected.provider === "groq"
    ? "GROQ_API_KEY"
    : "OPENROUTER_API_KEY";
  const apiKey = Deno.env.get(secretName);
  if (!apiKey) {
    return json({
      error: "provider_not_configured",
      message: `Falta agregar ${secretName} en Supabase → Edge Functions → Secrets.`,
    }, 503);
  }

  try {
    const text = selected.provider === "gemini"
      ? await callGemini(selected.model, messages, apiKey)
      : await callChatCompletions(selected.provider, selected.model, messages, apiKey);

    return json({
      text,
      model: selected.model,
      provider: selected.provider === "gemini"
        ? "Google AI Studio"
        : selected.provider === "groq"
        ? "Groq"
        : "OpenRouter",
    });
  } catch (error) {
    const message = error instanceof Error
      ? error.message
      : "No se pudo completar la solicitud al proveedor.";
    return json({ error: "provider_error", message }, 502);
  }
});
