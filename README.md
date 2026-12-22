# MindCore AI Programming

Plataforma web de programación asistida por IA, con chat multimodelo, Skills, gestión privada de archivos y módulos de creación. La memoria de largo plazo y varios módulos avanzados están en desarrollo por fases.

## Página publicada

**https://mincoreaistudio.samugithub.workers.dev/**

El frontend HTML5/CSS/JavaScript se sirve mediante Cloudflare Workers. El backend está basado en Supabase. No subas secretos ni credenciales al repositorio.

## Estado del proyecto

- Frontend responsive HTML5/CSS/JavaScript.
- Supabase Auth con número de cuenta, PostgreSQL con RLS y Storage privado.
- Edge Functions existentes: `ai-gateway`, `skills-catalog-sync` y `login-by-number`.
- Catálogo de modelos Gemini, Groq y OpenRouter.
- Integración Hugging Face para DeepSeek V4.1 Flash-1214 preparada en la rama `feature/mindcore-next-phase`; requiere `HF_TOKEN` y prueba real antes de desplegar.
- Skills integradas y biblioteca personal.
- Catálogo de complementos separado de Skills y modelos.
- Code Studio local con preview HTML aislado y descarga en la rama de desarrollo.
- Memoria manual por cuenta: crear, editar, pausar/reactivar y eliminar recuerdos. Solo recuerdos activos se consultan como contexto en `ai-gateway`; no existe captura automática de memoria.
- AI Agents con planificación desde el chat; la ejecución autónoma de herramientas sigue pendiente.
- 3D Studio con referencias oficiales a Spaces; generación, cola de tareas y visor siguen pendientes.

**Importante:** la presencia de una vista no significa que el módulo esté integrado de extremo a extremo. Consulta `docs/PROJECT_AUDIT.md` y `docs/PROGRESS.md` para el estado real por fase.

## Modelos y proveedores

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
| DeepSeek V4.1 Flash-1214 | Hugging Face / DeepInfra | `deepseek-ai/DeepSeek-V4.1-Flash-1214:deepinfra` |

DeepSeek ya no está en la lista de OpenRouter de MindCore. La integración Hugging Face requiere `HF_TOKEN`, está en una rama de revisión y no se ha probado con una llamada real. Hugging Face Inference Providers no ofrece créditos mensuales incluidos a cuentas Free según la documentación de precios consultada; no se anuncia uso ilimitado gratuito.

Guías:
- [Claves y proveedores](docs/API_KEYS.md)
- [Catálogo de modelos](docs/MODEL_CATALOG.md)
- [Fuentes de investigación](docs/RESEARCH_SOURCES.md)

## Publicación

- Rama de producción: `main`.
- Cloudflare Workers Builds publica commits de `main` conservando la URL oficial.
- Configuración de Static Assets y Preview: `wrangler.jsonc`.
- Exclusiones de assets públicos: `.assetsignore`.

La guía antigua de Netlify se conserva solo como documento histórico: [publicación manual antigua](docs/MANUAL_NETLIFY_RELEASE.md).

## Skills y complementos

- Skills: consulta [skills/README.md](skills/README.md). Las Skills integradas usan `SKILL.md`.
- Complementos: consulta [plugins/README.md](plugins/README.md). Una ficha de catálogo no representa por sí sola una conexión OAuth/API real.

## Seguridad

- Claves de proveedores solo en Supabase Edge Function Secrets.
- Bucket `user-files` privado y protegido por RLS/Storage policies.
- El código de archivos adjuntos se debe tratar como contenido no confiable.
- No ejecutar archivos importados como programas.
- Revisa [docs/PROJECT_AUDIT.md](docs/PROJECT_AUDIT.md) para advertencias de seguridad aún abiertas.

## Documentación

- [Auditoría del proyecto](docs/PROJECT_AUDIT.md)
- [Arquitectura](docs/ARCHITECTURE.md)
- [Progreso](docs/PROGRESS.md)
- [Persistencia de chat](docs/CHAT_PERSISTENCE.md)
- [3D Studio](docs/3D_STUDIO.md)
- [API keys](docs/API_KEYS.md)
