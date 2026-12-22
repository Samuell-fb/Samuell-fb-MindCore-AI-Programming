# MindCore AI Programming

Plataforma web de programación asistida por IA con Skills reutilizables, memoria por usuario, archivos privados y un catálogo separado de complementos.

## Página publicada

**https://mincoreaistudio.samugithub.workers.dev/**

Cloudflare Workers es el alojamiento público del frontend. El repositorio de código sigue siendo público; no se deben subir secretos ni credenciales.

## Estado

- Frontend responsive HTML5/CSS/JavaScript publicado con Cloudflare Workers.
- Backend Supabase activo con esquema inicial, RLS y bucket privado `user-files`.
- Tres Edge Functions desplegadas: `ai-gateway`, `skills-catalog-sync` y `login-by-number`.
- Registro por correo y contraseña con número de cuenta automático; primer acceso por correo o número y CAPTCHA Turnstile integrado en el frontend.
- Cuatro Skills integradas en GitHub y formulario de importación/guardado privado en Supabase.
- Catálogo independiente de modelos Gemini, Groq y OpenRouter.
- Apartado Complementos separado de Skills y modelos; tabla independiente creada en Supabase con RLS y acceso solo para cuentas autenticadas.

## Modelos

| Modelo | Proveedor | ID API |
|---|---|---|
| Gemini 4 Hydrogen | Google AI Studio | `gemini-4-hydrogen` |
| Gemini 3.8 Flash | Google AI Studio | `gemini-3.8-flash` |
| Gemini 3.5 Flash-Lite | Google AI Studio | `gemini-3.5-flash-lite` |
| GPT OSS 20B | Groq | `openai/gpt-oss-20b` |
| Qwen 3.8 27B | Groq | `qwen/qwen3.8-27b` |
| GPT OSS 120B | Groq | `openai/gpt-oss-120b` |
| GLM 5.3 | OpenRouter | `z-ai/glm-5.3:free` |
| Nemotron 3 Ultra | OpenRouter | `nvidia/nemotron-3-ultra-550b-a55b:free` |
| Nemotron 3.5 Super VL | OpenRouter | `nvidia/nemotron-3.5-super-vl:free` |
| DeepSeek V4 Flash | OpenRouter | `deepseek/deepseek-v4-flash:free` |

Los modelos gratuitos de OpenRouter están sujetos a cuotas y límites del proveedor. El selector ya muestra los modelos, pero falta configurar las claves para realizar llamadas reales.

## API keys

Una clave por proveedor:
- `GEMINI_API_KEY`
- `GROQ_API_KEY`
- `OPENROUTER_API_KEY`

Configúralas en Supabase → Edge Functions → Secrets. Guía: [docs/API_KEYS.md](docs/API_KEYS.md).

## Publicación en Cloudflare Workers

La URL oficial es https://mincoreaistudio.samugithub.workers.dev/ El proyecto está conectado al repositorio de GitHub y a la rama `main` mediante Cloudflare Workers Builds. Cuando se publica un nuevo commit en esa rama, Cloudflare puede construir y desplegar la nueva versión conservando la misma URL pública.

## Skills

Consulta [skills/README.md](skills/README.md). Agrega Skills mediante `SKILL.md` y actualiza `skills/catalog.json`. Las cuatro Skills integradas ya aparecen sincronizadas en Supabase; el secreto compartido debe mantenerse configurado para futuras sincronizaciones.

## Complementos

El catálogo independiente está documentado en [plugins/README.md](plugins/README.md). La vista y el formulario están conectados a `public.plugins`, creada en Supabase con RLS. Los registros personales se guardan como privados y pendientes de revisión.

## Pendientes de configuración

1. Guardar Site Key de Turnstile en `assets/js/config.js`.
2. Configurar Secret Key de Turnstile en Supabase Authentication → Bot and Abuse Protection.
3. Agregar las tres API keys de proveedores en Supabase Edge Function Secrets.
4. Probar el registro y listado del catálogo de complementos con una cuenta autenticada.

El AI gateway recibe actualmente texto. El flujo de carga de archivos e imágenes/PDFs todavía debe conectarse para aprovechar la entrada multimodal de Nemotron Super VL.

## Seguridad pendiente

Security Advisor sigue señalando la función preexistente `public.rls_auto_enable()` como SECURITY DEFINER ejecutable por `anon` y `authenticated`. Debe revisarse antes de dar por cerrado el hardening de producción.


## Nuevas guías de desarrollo

- [Chat multimodal y adjuntos](docs/CHAT_ATTACHMENTS.md)
- [Guía histórica de publicación manual en Netlify](docs/MANUAL_NETLIFY_RELEASE.md)
