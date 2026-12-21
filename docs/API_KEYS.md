# Configuración de API keys de MindCore

Las claves secretas de proveedores se guardan en **Supabase → Edge Functions → Secrets**. No las pegues en este chat y no las guardes en GitHub, HTML, CSS o JavaScript del navegador.

## Secretos que necesita el enrutador de IA

Abre el panel de secretos de tu proyecto MindCore:

https://supabase.com/dashboard/project/bgbbabwgmkkzpepymihe/functions/secrets

Agrega estos tres valores con el nombre exacto que aparece en la primera columna:

| Nombre del secreto | Proveedor | Dónde obtenerlo |
|---|---|---|
| `GEMINI_API_KEY` | Google AI Studio / Gemini API | https://aistudio.google.com/apikey |
| `GROQ_API_KEY` | Groq | https://console.groq.com/keys |
| `OPENROUTER_API_KEY` | OpenRouter | https://openrouter.ai/settings/keys |

Cada clave se pega directamente en Supabase como un secreto independiente. Las Edge Functions podrán leerlas mediante `Deno.env.get("GEMINI_API_KEY")`, `Deno.env.get("GROQ_API_KEY")` y `Deno.env.get("OPENROUTER_API_KEY")`.

## CAPTCHA de Cloudflare Turnstile

Turnstile utiliza dos claves distintas:

- **Site Key:** pública. Se añade a `assets/js/config.js`, en la propiedad `turnstileSiteKey`.
- **Secret Key:** privada. Se configura directamente en Supabase, en Authentication → Bot and Abuse Protection → CAPTCHA, eligiendo Cloudflare Turnstile.

Panel de protección Auth:

https://supabase.com/dashboard/project/bgbbabwgmkkzpepymihe/auth/protection

El registro de cuentas está bloqueado en la web hasta que se configure Turnstile. La Site Key puede estar en la configuración pública; la Secret Key nunca debe estar en el frontend.

## Claves públicas y privadas de Supabase

La clave `sb_publishable_...` que ya está en `assets/js/config.js` está diseñada para uso público, siempre con RLS habilitado y políticas correctas. Una clave `sb_secret_...` o `service_role` tiene permisos elevados y debe quedarse exclusivamente en el servidor.

## Estado real actual

- La URL de Supabase y su clave publicable ya están configuradas en el frontend.
- **GEMINI_API_KEY, GROQ_API_KEY y OPENROUTER_API_KEY todavía no se han agregado.**
- La función `ai-gateway` todavía no está desplegada.
- Por eso, el selector muestra los modelos, pero el chat todavía no realiza llamadas reales a los proveedores.
- No compartas ninguna clave secreta conmigo. Colócala directamente en el panel de secretos de Supabase.
