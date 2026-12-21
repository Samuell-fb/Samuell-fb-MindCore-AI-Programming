# Configuración de API keys y secretos

Las claves de proveedores se guardan en **Supabase → Edge Functions → Secrets**, nunca en GitHub ni en `assets/js/config.js`.

## 1. Claves de los modelos de IA

En el Dashboard de Supabase abre el proyecto MindCore AI Programming, entra en **Edge Functions → Secrets** y agrega:

| Nombre del secreto | Proveedor | Dónde obtenerlo |
| --- | --- | --- |
| `GEMINI_API_KEY` | Google AI Studio | En la sección API keys de Google AI Studio |
| `GROQ_API_KEY` | Groq | En la sección API Keys de GroqCloud |

La función `ai-gateway` lee estos secretos en el servidor. No copies los valores en un archivo del repositorio ni los pegues en el código del navegador.

## 2. Secretos para sincronizar Skills desde GitHub

Cuando `skills-catalog-sync` esté desplegada, configura un secreto propio llamado:

- `MINDCORE_SKILLS_SYNC_SECRET`: el mismo valor secreto en Supabase y en GitHub Actions.

En Supabase se agrega en **Edge Functions → Secrets**. En GitHub entra a **Settings → Secrets and variables → Actions → New repository secret** y crea el secreto con exactamente el mismo nombre.

También agrega en GitHub Actions la dirección de la función como variable o secreto llamado:

`MINDCORE_SKILLS_SYNC_URL=https://bgbbabwgmkkzpepymihe.supabase.co/functions/v1/skills-catalog-sync`

No uses la clave de Gemini o Groq como secreto de sincronización. Son credenciales distintas.

## 3. Cloudflare Turnstile para Auth

Al crear el widget de Turnstile obtendrás dos valores distintos:

- **Site Key**: valor público del widget. Va en `assets/js/config.js`, propiedad `turnstileSiteKey`.
- **Secret Key**: se configura en Supabase, dentro de **Authentication → Bot and Abuse Protection → CAPTCHA**. Nunca se sube a GitHub ni al navegador.

El formulario de registro seguirá bloqueado hasta que exista el widget y Supabase tenga habilitada la validación CAPTCHA.

## 4. Qué claves pueden estar en cada sitio

| Dato | Ubicación correcta |
| --- | --- |
| Supabase URL | `assets/js/config.js` |
| Supabase Publishable Key (`sb_publishable_...`) | `assets/js/config.js`, con RLS activo |
| Gemini API Key | Supabase Edge Function Secrets |
| Groq API Key | Supabase Edge Function Secrets |
| Turnstile Site Key | `assets/js/config.js` |
| Turnstile Secret Key | Supabase Auth CAPTCHA settings |
| `MINDCORE_SKILLS_SYNC_SECRET` | Supabase Edge Function Secrets y GitHub Actions Secrets |
| Supabase Secret Key / service_role | Solo servidor. Nunca GitHub, navegador ni HTML |

## 5. Estado de las funciones

- `ai-gateway`: el código está en GitHub, pero no está desplegada.
- `skills-catalog-sync`: el código está en GitHub, pero no está desplegada.
- Las API keys de Gemini y Groq todavía no están configuradas.
- `aiGatewayEnabled` permanece en `false` hasta que la función esté desplegada y probada.

El uso gratuito, las cuotas, los límites y las condiciones dependen del proveedor y del modelo. Una API key no garantiza uso ilimitado ni gratuito.
