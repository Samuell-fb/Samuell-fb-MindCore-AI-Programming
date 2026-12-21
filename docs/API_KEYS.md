# Configuración de API keys

Las claves de proveedores se guardan en **Supabase → Edge Functions → Secrets**, nunca en GitHub ni en `assets/js/config.js`.

## Secretos que necesita ai-gateway

| Nombre | Proveedor | Dónde se obtiene |
| --- | --- | --- |
| `GEMINI_API_KEY` | Google AI Studio | API key del proyecto de Google AI Studio |
| `GROQ_API_KEY` | GroqCloud | API key del proyecto de GroqCloud |

Agrega cada nombre y su valor como secreto independiente en el panel de Supabase. No pegues estos valores en un commit, issue, chat público, archivo .env versionado o captura de pantalla.

## Claves públicas vs. secretas

- `SUPABASE_URL` y `sb_publishable_...`: pueden estar en el cliente web cuando RLS está correctamente configurado.
- `GEMINI_API_KEY` y `GROQ_API_KEY`: solo en secretos de Edge Functions.
- `sb_secret_...` o `service_role`: solo servidor. Nunca navegador.

La clave publicable ya configurada en `assets/js/config.js` no es la clave de Gemini ni Groq.

## Antes de activar las llamadas

1. Configura los secretos de Gemini y Groq en Supabase.
2. Despliega la Edge Function `ai-gateway`.
3. Cambia `aiGatewayEnabled` a `true` en la configuración pública cuando la función esté lista.
4. Prueba una llamada con una cuenta autenticada y revisa cuotas del proveedor.

Los límites y precios dependen del plan y del modelo. Tener una API key no significa que el uso sea ilimitado ni siempre gratuito.
