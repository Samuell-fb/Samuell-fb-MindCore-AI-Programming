# MindCore AI Programming

Plataforma web responsive de IA para programar y crear: chat multimodelo, memoria controlada por el usuario, biblioteca privada de archivos, Code Studio multiparchivo, Skills y módulos de creación.

## Página publicada

**https://mincoreaistudio.samugithub.workers.dev/**

El frontend HTML5/CSS/JavaScript se sirve mediante Cloudflare Workers. El backend está basado en Supabase. No subas secretos ni credenciales al repositorio.

## Estado del proyecto

- Frontend responsive HTML5/CSS/JavaScript.
- Supabase Auth con número de cuenta, PostgreSQL con RLS y Storage privado.
- Edge Functions: ai-gateway, three-d-gateway, skills-catalog-sync y login-by-number.
- Catálogo multimodelo con Gemini, Groq y OpenRouter.
- Adaptador Hugging Face para DeepSeek V4.1 Flash-1214 preparado; requiere HF_TOKEN y prueba real antes de activarse.
- Skills integradas y biblioteca personal.
- Catálogo de complementos separado de Skills y modelos.
- **Mis archivos:** carga a Supabase Storage privado, listado por cuenta, vista previa de imagen/audio/vídeo/PDF y texto, descarga con enlaces firmados temporales y eliminación coordinada de objeto y metadata. La vista previa de HTML muestra el código como texto y nunca lo ejecuta. Los archivos internos de Code Studio quedan fuera de esta biblioteca.
- **Code Studio:** editor multiparchivo HTML/CSS/JS y formatos de texto/código, importación, borrador local separado por cuenta, sincronización con Storage privado, preview en iframe sandbox con CSP, descarga individual y exportación ZIP. La restauración usa los archivos remotos como fuente canónica cuando existen. No incluye terminal ni ejecución de proyectos en servidor.
- Memoria manual: crear, editar, pausar/reactivar y eliminar recuerdos. Solo recuerdos activos se consultan como contexto en ai-gateway; no existe captura automática.
- AI Agents tiene una vista de planificación desde el chat; la ejecución autónoma de herramientas sigue pendiente.
- 3D Studio consulta los esquemas reales de TRELLIS.2 y Hunyuan3D 2.1 mediante `three-d-gateway` (v1 activa, JWT). La generación, cola persistente, almacenamiento de GLB y visor 3D siguen pendientes.

## Backend y persistencia

- Supabase `ai-gateway` v14 y `three-d-gateway` v1 activas con verificación JWT.
- La migración chat_history_persistence está aplicada y registrada como 20261223010515.
- El bucket user-files es privado y tiene un límite vigente de 20 MiB por objeto.
- El gateway valida la propiedad de la conversación y de cada adjunto antes de usarlos.
- Los artefactos de texto/código que la IA genere con el bloque acordado pueden guardarse en Storage y asociarse al mensaje.

**Importante:** la presencia de una vista no significa que esté probada de extremo a extremo. Las pruebas de navegación, recuperación de sesión, memoria y aislamiento entre dos cuentas aún deben completarse. La rama de continuación sigue en PR #2 y no está publicada en producción.

## Modelos y proveedores

| Modelo | Proveedor | ID API |
|---|---|---|
| Gemini 4 Hydrogen | Google AI Studio | gemini-4-hydrogen |
| Gemini 3.8 Flash | Google AI Studio | gemini-3.8-flash |
| Gemini 3.5 Flash-Lite | Google AI Studio | gemini-3.5-flash-lite |
| GPT OSS 20B | Groq | openai/gpt-oss-20b |
| Qwen 3.8 27B | Groq | qwen/qwen3.8-27b |
| GPT OSS 120B | Groq | openai/gpt-oss-120b |
| GLM 5.3 | OpenRouter | z-ai/glm-5.3:free |
| Nemotron 3 Ultra | OpenRouter | nvidia/nemotron-3-ultra-550b-a55b:free |
| Nemotron 3.5 Super VL | OpenRouter | nvidia/nemotron-3.5-super-vl:free |
| DeepSeek V4.1 Flash-1214 | Hugging Face / DeepInfra | deepseek-ai/DeepSeek-V4.1-Flash-1214:deepinfra |

DeepSeek ya no está en la ruta de OpenRouter de MindCore. La integración Hugging Face requiere HF_TOKEN y autorización explícita del administrador para inferencia que pueda generar cargos. No se anuncia como ilimitada ni gratuita.

Guías:
- API keys y proveedores: docs/API_KEYS.md
- Catálogo de modelos: docs/MODEL_CATALOG.md
- Fuentes de investigación: docs/RESEARCH_SOURCES.md

## Publicación

- Rama de producción: main.
- Cloudflare Workers Builds publica commits de main conservando la URL oficial.
- Configuración de Static Assets y Preview: wrangler.jsonc.
- Exclusiones de assets públicos: .assetsignore.

Los cambios de la rama feature no deben considerarse publicados hasta que se integren en main y Cloudflare confirme el nuevo deployment. La guía antigua de Netlify se conserva solo como documento histórico en docs/MANUAL_NETLIFY_RELEASE.md.

## Skills y complementos

- Skills: consulta skills/README.md. Las Skills integradas usan SKILL.md.
- Complementos: consulta plugins/README.md. Una ficha de catálogo no representa por sí sola una conexión OAuth/API real.

## Seguridad

- Las claves de proveedores solo viven en Supabase Edge Function Secrets.
- El bucket user-files es privado y está protegido por políticas RLS y de Storage.
- Las URLs firmadas son temporales y no deben guardarse como rutas permanentes.
- La función de event trigger `public.rls_auto_enable()` conserva su rol de habilitar RLS, pero su permiso EXECUTE fue revocado a PUBLIC, anon, authenticated y service_role mediante la migración `20261226001710`.
- Los archivos, prompts y texto extraído son contenido no confiable.
- La vista previa HTML de la biblioteca muestra texto; Code Studio utiliza iframe sandbox sin allow-same-origin y CSP restrictiva.
- No se ejecutan archivos importados como programas en el servidor.

## Documentación

- Auditoría: docs/PROJECT_AUDIT.md
- Arquitectura: docs/ARCHITECTURE.md
- Progreso: docs/PROGRESS.md
- Persistencia de chat: docs/CHAT_PERSISTENCE.md
- Biblioteca y Code Studio: docs/FILE_LIBRARY.md
- 3D Studio: docs/3D_STUDIO.md
- API keys: docs/API_KEYS.md


Descripción corta del repositorio: consulta [docs/GITHUB_ABOUT_DESCRIPTION.md](docs/GITHUB_ABOUT_DESCRIPTION.md) para copiar la descripción recomendada en GitHub About.


## Estado de verificación (26 de diciembre de 2026)

La rama feature/mindcore-next-phase contiene correcciones recientes para la consistencia de archivos y el aislamiento de sesión: subida de Mis archivos con comprobación de metadata y limpieza compensatoria, respuestas obsoletas descartadas al cambiar de cuenta, restauración de Code Studio desde la copia remota incluso cuando está vacía, y consultas de historial/adjuntos vinculadas al propietario capturado. El PR #2 permanece Draft. Antes de integrarlo siguen pendientes las pruebas E2E con dos cuentas, Auth/Turnstile y revisión visual móvil/escritorio. AI Agents todavía no ejecuta herramientas autónomas y 3D Studio todavía no crea modelos; ambas capacidades están identificadas como pendientes.


## Verificación de la revisión correctiva · 26 de diciembre de 2026

- Commit de referencia: `9dd5fe90e336f2f5fa292d68f8ef8e238448e571`.
- GitHub Actions: ejecución push #164 y pull_request #165 completadas con éxito; sintaxis, 11 pruebas estáticas de regresión y comprobación Deno/TypeScript de cuatro Edge Functions.
- Cloudflare Preview: build `4f630e72-b580-4418-95fd-e63581db23ac` completado con éxito para el mismo commit. La prueba visual desde navegador y E2E con cuentas reales siguen pendientes.


## Sitio oficial y Preview de desarrollo

- **Sitio oficial de producción:** https://mincoreaistudio.samugithub.workers.dev/ (Worker `mincoreaistudio`, despliegue actualmente enlazado a `main`).
- **Preview de la rama:** https://feature-mindcore-next-phase-mincoreaistudio.samugithub.workers.dev (solo para validación; no reemplaza la URL oficial).
- La última compilación de Preview corresponde al commit `50ad40f2dc5d64c7d7c159c783072d7141c00041` y terminó correctamente. El Worker oficial aún tiene el despliegue anterior del 23 de diciembre de 2026; no afirmar que el frontend de esta rama ya está publicado en producción.
- Supabase `login-by-number` se actualizó a la versión 10 el 26 de diciembre de 2026 para limitar CORS al origen oficial y a los previews autorizados.
