import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

const MODELS: Record<string, { provider: "gemini" | "groq"; model: string }> = {
  "gemini-3.8-flash": { provider: "gemini", model: "gemini-3.8-flash" },
  "gemini-3.5-flash-lite": { provider: "gemini", model: "gemini-3.5-flash-lite" },
  "openai/gpt-oss-20b": { provider: "groq", model: "openai/gpt-oss-20b" },
  "openai/gpt-oss-120b": { provider: "groq", model: "openai/gpt-oss-120b" },
  "qwen/qwen3.8-27b": { provider: "groq", model: "qwen/qwen3.8-27b" },
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const authorization = req.headers.get("Authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) return json({ error: "Se requiere iniciar sesión." }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const publishableKeysRaw = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
  if (!supabaseUrl || !publishableKeysRaw) {
    return json({ error: "La función no tiene la configuración de Supabase." }, 500);
  }

  let publishableKey: string;
  try {
    const keys = JSON.parse(publishableKeysRaw);
    publishableKey = keys.default;
    if (!publishableKey) throw new Error("default key missing");
  } catch {
    return json({ error: "No se pudo leer la clave publicable del proyecto." }, 500);
  }

  const supabase = createClient(supabaseUrl, publishableKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  if (userError || !userData.user) return json({ error: "Sesión no válida." }, 401);

  let body: { model?: string; messages?: Array<{ role: string; content: string }> };
  try {
    body = await req.json();
  } catch {
    return json({ error: "El cuerpo de la solicitud no es JSON válido." }, 400);
  }

  const modelId = String(body.model ?? "");
  const selected = MODELS[modelId];
  if (!selected) return json({ error: "Modelo no permitido o ID todavía no verificado." }, 400);
  if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 30) {
    return json({ error: "Envía entre 1 y 30 mensajes." }, 400);
  }

  const messages = body.messages.map((message) => {
    const role = ["user", "assistant"].includes(message.role) ? message.role : "user";
    const content = String(message.content ?? "");
    return { role, content: content.slice(0, 16000) };
  });
  if (messages.every((message) => !message.content.trim())) {
    return json({ error: "El mensaje está vacío." }, 400);
  }

  try {
    if (selected.provider === "gemini") {
      const apiKey = Deno.env.get("GEMINI_API_KEY");
      if (!apiKey) return json({ error: "Falta configurar GEMINI_API_KEY en Supabase." }, 503);
      const contents = messages.map((message) => ({
        role: message.role === "assistant" ? "model" : "user",
        parts: [{ text: message.content }],
      }));
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${selected.model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents,
            generationConfig: { maxOutputTokens: 4096 },
          }),
        },
      );
      const payload = await response.json();
      if (!response.ok) {
        return json({ error: "El proveedor Gemini rechazó la solicitud.", providerStatus: response.status }, 502);
      }
      const text = payload?.candidates?.[0]?.content?.parts
        ?.map((part: { text?: string }) => part.text ?? "")
        .join("") ?? "";
      if (!text) return json({ error: "Gemini no devolvió texto." }, 502);
      return json({ text, model: selected.model, provider: "Google AI Studio" });
    }

    const apiKey = Deno.env.get("GROQ_API_KEY");
    if (!apiKey) return json({ error: "Falta configurar GROQ_API_KEY en Supabase." }, 503);
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: selected.model,
        messages,
        max_tokens: 4096,
      }),
    });
    const payload = await response.json();
    if (!response.ok) {
      return json({ error: "El proveedor Groq rechazó la solicitud.", providerStatus: response.status }, 502);
    }
    const text = payload?.choices?.[0]?.message?.content ?? "";
    if (!text) return json({ error: "Groq no devolvió texto." }, 502);
    return json({ text, model: selected.model, provider: "Groq" });
  } catch {
    return json({ error: "No se pudo contactar con el proveedor de IA." }, 502);
  }
});
