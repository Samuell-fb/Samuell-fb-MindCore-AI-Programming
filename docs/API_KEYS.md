# Configuración de claves de MindCore AI Programming

Las claves privadas se guardan en **Supabase → Edge Functions → Secrets**. Nunca deben estar en GitHub, HTML, JavaScript del navegador, archivos de configuración públicos ni en este chat.

Panel de secretos:
https://supabase.com/dashboard/project/bgbbabwgmkkzpepymihe/functions/secrets

## Claves por proveedor

| Secreto | Proveedor | Uso en MindCore |
|---|---|---|
| `GEMINI_API_KEY` | Google AI Studio | Modelos Gemini listados en `assets/js/models.js`. |
| `GROQ_API_KEY` | Groq | GPT OSS y Qwen cuando los IDs estén activos en Groq. |
| `OPENROUTER_API_KEY` | OpenRouter | GLM y Nemotron del catálogo OpenRouter. DeepSeek ya no se enruta por OpenRouter. |
| `HF_TOKEN` | Hugging Face Inference Providers y Hugging Face Spaces | Todos los modelos de texto registrados en `ai-gateway` y las consultas a Spaces de `three-d-gateway`. Es el mismo secreto en ambas funciones. |
| `MINDCORE_SKILLS_SYNC_SECRET` | Sincronización Skills | Secreto compartido entre Supabase y GitHub Actions. |

Crea credenciales únicamente en sus portales oficiales:
- Google AI Studio: https://aistudio.google.com/apikey
- GroqCloud: https://console.groq.com/keys
- OpenRouter: https://openrouter.ai/settings/keys
- Hugging Face: https://huggingface.co/settings/tokens

Configura el secreto `HF_TOKEN` con permiso de inferencia. El valor nunca debe enviarse al frontend ni guardarse en la rama de GitHub. La misma variable se lee desde ambos gateways, por lo que no se necesita una segunda clave de Hugging Face.

## DeepSeek con Hugging Face

El adaptador de esta rama utiliza:
- Modelo: `deepseek-ai/DeepSeek-V4.1-Flash-1214`
- Proveedor de inferencia: `deepinfra`
- Endpoint: `https://router.huggingface.co/v1/chat/completions`
- ID público del catálogo MindCore: `deepseek-ai/DeepSeek-V4.1-Flash-1214:deepinfra`

Hugging Face Inference Providers cobra según el proveedor. La documentación de precios consultada indica que las cuentas Free no tienen créditos mensuales incluidos. El precio listado para este modelo/proveedor puede cambiar; verifica el precio actual antes de permitir que usuarios consuman inferencia.

**No marques este modelo como gratuito.** Antes de desplegar `ai-gateway`, configura `HF_TOKEN` y realiza una llamada de prueba desde el backend. No envíes el token por chat.

## Sincronización de Skills

La función `skills-catalog-sync` requiere el secreto:
- `MINDCORE_SKILLS_SYNC_SECRET`

Guarda el mismo valor en:
1. Supabase → Edge Functions → Secrets.
2. GitHub → Settings → Secrets and variables → Actions.

El workflow del repositorio ya contiene la URL de la Edge Function. Nunca reutilices una API key de proveedor para esta sincronización.

## Cloudflare Turnstile y Supabase Auth

Dominio de producción:
- `mincoreaistudio.samugithub.workers.dev`

En el widget de Turnstile, autoriza:
- `mincoreaistudio.samugithub.workers.dev`
- `localhost` solo si haces pruebas locales.

Obtendrás dos claves:
- **Site Key:** pública. Se coloca en `assets/js/config.js`, en `turnstileSiteKey`.
- **Secret Key:** privada. Se configura en Supabase → Authentication → Bot and Abuse Protection → CAPTCHA como Cloudflare Turnstile.

Panel de Supabase Auth:
https://supabase.com/dashboard/project/bgbbabwgmkkzpepymihe/auth/protection

En Supabase → Authentication → URL Configuration:
- **Site URL:** `https://mincoreaistudio.samugithub.workers.dev/`
- **Additional Redirect URLs:** añade `https://mincoreaistudio.samugithub.workers.dev/**`.

No pongas la Secret Key en GitHub ni en el navegador. Después de guardar la Site Key y el hostname, prueba registro, login, recuperación de contraseña y cierre de sesión.

## Publicación en Cloudflare Workers

- Rama de producción: `main`.
- Comando de despliegue: `npx wrangler deploy`.
- Comando de Preview: `npx wrangler preview`.
- Directorio raíz: `/`.
- El archivo `wrangler.jsonc` declara `assets.directory` y `previews: {}`.
- `.assetsignore` excluye los archivos internos del repositorio.

No cambies comandos ni root directory en el dashboard mientras coincidan con el repositorio. Las modificaciones realizadas en la rama feature solo aparecerán en producción después de revisar y fusionar el PR.

## Claves de Supabase

- Publishable key: permitida en frontend solo con RLS correctamente configurado.
- Secret key o `service_role`: exclusivamente servidor. Nunca cliente web.

## Estado y advertencias

- `ai-gateway`: desplegada en producción antes de esta rama; el adapter Hugging Face de esta rama aún no está desplegado ni probado con `HF_TOKEN`.
- `skills-catalog-sync`: Edge Function existente; conserva el secreto compartido si las GitHub Actions ya lo utilizan.
- `login-by-number`: Edge Function existente; CAPTCHA debe verificarse también en Supabase Auth.
- Hugging Face ZeroGPU tiene cuotas diarias por cuenta; no es una capacidad ilimitada para todos los usuarios.
- Tener una API key no garantiza uso gratuito ni disponibilidad permanente. Respeta cuotas, precios y límites por proveedor.

Fuentes oficiales:
- https://huggingface.co/docs/inference-providers/pricing
- https://huggingface.co/docs/inference-providers/providers
- https://huggingface.co/docs/hub/spaces-agents
- https://developers.cloudflare.com/workers/static-assets/


## Estado de Hugging Face · 25 de diciembre de 2026
El catálogo de Inference Providers verifica DeepSeek V4.1 Flash-1214 en DeepInfra, Kimi K3.1 Pro en Together y GLM 5.3 Flash en Fireworks. Los precios publicados consultados son US$0.10/0.29, US$2/10 y US$0.08/0.25 por millón de tokens de entrada/salida, respectivamente; pueden cambiar.

Supabase `ai-gateway` v16 está activa y reconoce:
- `deepseek-ai/DeepSeek-V4.1-Flash-1214:deepinfra`
- `moonshotai/Kimi-K3.1-Pro:together`
- `zai-org/GLM-5.3-Flash:fireworks-ai`

Estos modelos siguen pendientes de una llamada real desde MindCore. Se necesita `HF_TOKEN` con permiso adecuado y que el proveedor/modelo esté disponible. La variable `HF_INFERENCE_ALLOW_PAID=true` es el bloqueo del servidor para inferencia que pueda generar cargos; no se debe habilitar sin revisar saldo/precio y autorizar el gasto.

El mismo secreto `HF_TOKEN` se utiliza actualmente por `three-d-gateway` v1 para inspeccionar los Spaces TRELLIS.2 y Hunyuan3D 2.1. La generación 3D aún no está implementada. Los tokens de Spaces ZeroGPU consumen la cuota de la cuenta asociada; no se debe compartir una cuenta/token como capacidad gratuita ilimitada para todos los usuarios.

No compartas `HF_TOKEN` por chat. Configúralo manualmente en Supabase Edge Function Secrets.
