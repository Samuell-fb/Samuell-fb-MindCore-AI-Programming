# Configuración de claves de MindCore

Las claves privadas se guardan en **Supabase → Edge Functions → Secrets**, nunca en GitHub, HTML, CSS, JavaScript del navegador ni en este chat.

Abre:
https://supabase.com/dashboard/project/bgbbabwgmkkzpepymihe/functions/secrets

## Una clave por proveedor

No necesitas una API key por cada modelo. Una clave de cuenta/proyecto por proveedor sirve para los modelos de ese mismo proveedor:

| Secreto | Proveedor | Modelos que utiliza |
|---|---|---|
| `GEMINI_API_KEY` | Google AI Studio | Gemini 4 Hydrogen, Gemini 3.8 Flash y Gemini 3.5 Flash-Lite |
| `GROQ_API_KEY` | Groq | GPT OSS 20B, Qwen 3.8 27B y GPT OSS 120B |
| `OPENROUTER_API_KEY` | OpenRouter | GLM 5.3, Nemotron 3 Ultra, Nemotron 3.5 Super VL y DeepSeek V4 Flash |

Crea las claves desde:
- Google AI Studio: https://aistudio.google.com/apikey
- GroqCloud: https://console.groq.com/keys
- OpenRouter: https://openrouter.ai/settings/keys

Pega cada valor directamente en Supabase con el nombre exacto de la tabla. No lo guardes en el repositorio.

## Sincronización de Skills: GitHub Actions

La función `skills-catalog-sync` está desplegada, pero la sincronización real necesita secretos.

En Supabase Edge Functions → Secrets agrega:
- `MINDCORE_SKILLS_SYNC_SECRET`: una cadena aleatoria larga y exclusiva para esta tarea.

En GitHub entra a **Settings → Secrets and variables → Actions → New repository secret** y agrega solo:
- `MINDCORE_SKILLS_SYNC_SECRET` = exactamente el mismo valor que guardaste en Supabase.

La URL de la función ya está configurada en el workflow, así que no necesitas crear `MINDCORE_SKILLS_SYNC_URL`. No reutilices una API key de Gemini, Groq u OpenRouter para esta sincronización. Después, abre Actions → **Sync built-in Skills to Supabase** → Run workflow.

## Cloudflare Turnstile para Auth

Crea un widget Turnstile y autoriza los dominios:
- `mincoreaistudio.netlify.app`
- `localhost` (solo para pruebas locales)

Obtendrás dos claves distintas:
- **Site Key:** pública. Va en `assets/js/config.js`, en `turnstileSiteKey`.
- **Secret Key:** privada. Se configura en Supabase → Authentication → Bot and Abuse Protection → CAPTCHA; selecciona Cloudflare Turnstile y guarda el secreto.

Panel de protección Auth:
https://supabase.com/dashboard/project/bgbbabwgmkkzpepymihe/auth/protection

En **Authentication → URL Configuration** configura:
- **Site URL:** `https://mincoreaistudio.netlify.app/`
- **Additional Redirect URLs:** agrega esa misma dirección. Para desarrollo local, agrega la URL de localhost que uses.

Esto permite que el enlace de recuperación regrese a la página publicada, donde el formulario detecta el evento de recuperación y permite establecer la contraseña nueva.

No pongas la Secret Key en GitHub ni en el navegador. Después de guardar la Site Key en `assets/js/config.js`, Netlify debe publicar el nuevo commit. Comprueba que el sitio esté conectado al repositorio GitHub y que la rama de producción sea `main`.

## Claves de Supabase

- `sb_publishable_...`: puede estar en el frontend con RLS y políticas correctas.
- `sb_secret_...` o `service_role`: solo servidor, nunca cliente web.

## Estado real

- `ai-gateway`: desplegada y activa. Espera las tres claves de proveedor.
- `skills-catalog-sync`: desplegada y activa. Se verificaron cuatro Skills integradas en Supabase. Conserva el mismo `MINDCORE_SKILLS_SYNC_SECRET` en ambos servicios para futuras sincronizaciones.
- `login-by-number`: desplegada y activa. Espera que Auth tenga CAPTCHA activo y la Site Key en el cliente.
- Página oficial indicada: https://mincoreaistudio.netlify.app/
- Tener una API key no garantiza uso gratuito o ilimitado. Respeta cuotas y límites de cada proveedor.
