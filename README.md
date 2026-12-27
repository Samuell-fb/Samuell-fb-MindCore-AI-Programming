# MindCore AI Programming

Plataforma web responsive de IA para programar y crear, construida con HTML5, CSS3, JavaScript, Supabase y Cloudflare Workers.

## Página oficial

**https://mincoreaistudio.samugithub.workers.dev/**

Esta es la única URL pública oficial del producto. Los cambios de la rama de desarrollo no se consideran publicados hasta que se integren y se verifique el despliegue del mismo Worker.

## Arquitectura

- **Frontend:** HTML5, CSS3 y JavaScript sin migrar a un framework.
- **Backend:** Supabase Auth, PostgreSQL con RLS, Storage privado y Edge Functions.
- **Hosting:** Cloudflare Worker `mincoreaistudio`.
- **Repositorio:** [Samuell-fb/MindCore AI Programming](https://github.com/Samuell-fb/Samuell-fb-MindCore-AI-Programming).
- **Producción:** rama `main`.
- **Desarrollo permanente:** rama `feature/mindcore-actualizaciones-futuras`, creada desde `main` para las próximas actualizaciones.

## Capacidades implementadas en la rama de desarrollo

- **Cuentas:** registro con correo y contraseña, número de cuenta y login por número o correo; integración de Turnstile/CAPTCHA.
- **Chat multimodelo:** adaptadores de Google AI Studio, Groq, OpenRouter y Hugging Face en el gateway.
- **Memoria:** recuerdos manuales con crear, editar, pausar, reactivar, buscar y borrar.
- **Historial:** conversaciones y mensajes persistentes en Supabase, restauración y asociación opcional por proyecto.
- **Proyectos privados:** espacios de trabajo por usuario para agrupar conversaciones, con RLS y relación de propietario validada en PostgreSQL.
- **Mis archivos:** biblioteca privada con carga, listado por propietario, vista previa de formatos compatibles, descarga firmada y eliminación.
- **Code Studio:** editor multiparchivo HTML/CSS/JS, importación, guardado, sincronización privada, preview aislado, descarga individual y ZIP. No incluye terminal ni ejecución de código de servidor.
- **Skills:** catálogo integrado y biblioteca personal. Una Skill es un paquete reutilizable de instrucciones y recursos para una tarea especializada.
- **Complementos:** catálogo separado de modelos y Skills; una ficha no equivale a una integración OAuth/API activa.
- **AI Agents:** planificador asistido desde el chat; todavía no es un orquestador autónomo.
- **3D Studio:** inspección dinámica de Hunyuan3D 2.1 y TRELLIS.2, historial privado de tareas y base de visor GLB/GLTF. La generación está bloqueada porque el código desplegado de Hunyuan mantiene texto a 3D deshabilitado; TRELLIS.2 requiere imagen y no se habilita entrada visual en esta fase.

La presencia de una vista o de código no significa que una función haya pasado pruebas E2E. Los módulos privados siguen requiriendo comprobación de sesión y aislamiento con dos cuentas.

## Modelos de IA

| Modelo | Proveedor | Identificador | Estado en MindCore |
|---|---|---|---|
| Gemini 4 Hydrogen | Google AI Studio | `gemini-4-hydrogen` | Catálogo existente; disponibilidad del proveedor por comprobar |
| Gemini 3.8 Flash | Google AI Studio | `gemini-3.8-flash` | Catálogo existente; disponibilidad del proveedor por comprobar |
| Gemini 3.5 Flash-Lite | Google AI Studio | `gemini-3.5-flash-lite` | Catálogo existente; disponibilidad del proveedor por comprobar |
| GPT OSS 20B / 120B | Groq | `openai/gpt-oss-20b`, `openai/gpt-oss-120b` | Catálogo existente; cuota y credenciales requeridas |
| Qwen 3.8 27B | Groq | `qwen/qwen3.8-27b` | Catálogo existente; cuota y credenciales requeridas |
| GLM 5.3 | OpenRouter | `z-ai/glm-5.3:free` | Catálogo existente; sujeto a límites |
| Nemotron 3 Ultra | OpenRouter | `nvidia/nemotron-3-ultra-550b-a55b:free` | Catálogo existente; sujeto a límites |
| Nemotron 3.5 Super VL | OpenRouter | `nvidia/nemotron-3.5-super-vl:free` | Catálogo existente; sujeto a límites |
| OpenRouter Free Router | OpenRouter | `openrouter/free` | Seleccionable; falta una llamada real de verificación desde MindCore |
| DeepSeek V4.1 Flash-1214 | Hugging Face / DeepInfra | `deepseek-ai/DeepSeek-V4.1-Flash-1214:deepinfra` | Ruta registrada; primera inferencia MindCore pendiente |
| DeepSeek V4 Pro-0813 | Hugging Face / DeepInfra | `deepseek-ai/DeepSeek-V4-Pro-0813:deepinfra` | Ruta registrada; primera inferencia MindCore pendiente |
| Kimi K3.1 Pro | Hugging Face / Fireworks | `moonshotai/Kimi-K3.1-Pro:fireworks-ai` | Ruta registrada; primera inferencia MindCore pendiente |
| Kimi K3 | Hugging Face / Fireworks | `moonshotai/Kimi-K3:fireworks-ai` | Ruta registrada; primera inferencia MindCore pendiente |
| Kimi K2.6 | Hugging Face / DigitalOcean | `moonshotai/Kimi-K2.6:digitalocean` | Ruta registrada; primera inferencia MindCore pendiente |
| GLM 5.3 Flash | Hugging Face / Fireworks | `zai-org/GLM-5.3-Flash:fireworks-ai` | Ruta registrada; primera inferencia MindCore pendiente |
| GLM-5 | Sin proveedor exacto confirmado | Sin ID de Inference Providers | No disponible en MindCore |

Los seis modelos Hugging Face con rutas publicadas están registrados en `models.js` y en `ai-gateway` **v19**. Se reutiliza un único secreto de servidor `HF_TOKEN`, compartido con `three-d-gateway`; no se necesita una segunda API key. El estado del catálogo verifica ID/proveedor, no una inferencia real ya probada desde MindCore. El gateway mantiene la selección manual en HTTP 402 y excluye esos modelos del enrutamiento automático mientras `HF_INFERENCE_ALLOW_PAID` no sea exactamente `true`. No se anuncia uso gratuito ilimitado. GLM-5 exacto permanece no disponible por falta de proveedor confirmado.

## Modelos de IA 3D

| Space | Flujo documentado | Estado |
|---|---|---|
| Microsoft TRELLIS.2 | Imagen a modelo 3D GLB | Inspección de esquema; envío de imagen deshabilitado |
| Tencent Hunyuan3D 2.1 | Texto e imagen según su guía | Inspección solamente; el código activo tiene texto a 3D deshabilitado |
| Stability AI Stable Fast 3D | Candidato de imagen a 3D | Deshabilitado hasta verificar su API |

Los Spaces requieren un token en el servidor y consumen cuotas de la cuenta asociada. El mecanismo de cuota compartida está preparado, pero no se inician trabajos mientras los Spaces verificados no dispongan de una ruta operativa.

## Estado de infraestructura verificado

- Supabase `ai-gateway`: versión **19**, activa, JWT requerido; registra seis modelos de texto de Hugging Face con el mismo `HF_TOKEN` de 3D Studio y mantiene protección de inferencia pagada.
- Supabase `login-by-number`: versión **10**, activa; el código desplegado tiene CORS con orígenes permitidos y sin comodín.
- Supabase `three-d-gateway`: versión **3** activa, JWT requerido; inspecciona los Spaces y bloquea la generación no soportada.
- Supabase `skills-catalog-sync`: versión **8**, activa.
- GitHub Actions del commit `e1eb41f`: workflow pull_request **#180 SUCCESS**.
- Cloudflare Worker oficial: el último deployment consultado seguía siendo el de **23 de diciembre de 2026**; el frontend de la rama no se ha integrado a producción.

La preflight HTTP de CORS se probó desde el navegador en el origen oficial y respondió 401 por credenciales deliberadamente inválidas, sin error CORS. Los flujos válidos de autenticación y el aislamiento entre dos cuentas reales aún necesitan pruebas manuales.

## Publicación y seguridad

- No publiques secretos en GitHub ni en el frontend.
- `HF_TOKEN`, `GEMINI_API_KEY`, `GROQ_API_KEY` y `OPENROUTER_API_KEY` son secretos de servidor.
- El bucket `user-files` es privado y limita cada objeto a 20 MiB.
- RLS debe verificarse con dos cuentas reales antes de integrar el PR.
- El repositorio permanece **público** por decisión del propietario; no hay ningún cambio de visibilidad pendiente.
- No se fusionará el PR ni se actualizará el Worker oficial hasta completar las pruebas de aceptación y revisar la compatibilidad del backend.

## Documentación

- Auditoría: `docs/PROJECT_AUDIT.md`
- Progreso: `docs/PROGRESS.md`
- Arquitectura: `docs/ARCHITECTURE.md`
- Despliegue: `docs/DEPLOYMENT.md`
- Modelos: `docs/MODELS_AND_PROVIDERS.md`
- Claves: `docs/API_KEYS.md`
- Archivos: `docs/FILE_PIPELINE.md`
- 3D Studio: `docs/3D_STUDIO.md`
- Pruebas: `docs/TEST_PLAN.md`
- Skills: `skills/README.md`
- Complementos: `plugins/README.md`


## Diseño de interfaz

La portada, el dashboard, el chat y Code Studio siguen una identidad visual futurista basada en las referencias del proyecto: núcleo neural violeta/cian, superficies oscuras, navegación móvil y panel de asistencia contextual. Las capacidades aún no terminadas aparecen marcadas como parciales o en desarrollo.


## Robustez del Chat · 27 de diciembre de 2026

El gateway de chat ahora normaliza el historial antes de enviarlo a los proveedores:

- Descarta filas antiguas vacías, mal formadas o demasiado largas sin descartar el mensaje nuevo.
- Conserva un máximo de 20 turnos, 12,000 caracteres por mensaje y 40,000 caracteres totales.
- Combina turnos consecutivos del mismo rol y mantiene el último mensaje como una solicitud del usuario.
- Si el mensaje nuevo es demasiado largo, muestra un error específico; no culpa al historial completo.
- En modo Auto, los errores de autenticación/configuración, modelo, cuota, límite y disponibilidad permiten probar el siguiente proveedor configurado.
- En modo manual, se mantiene el modelo elegido y se muestra el error de ese proveedor; no se cambia silenciosamente de modelo.
- Los niveles de razonamiento se envían al gateway. La interfaz informa el nivel solicitado y el nivel aplicado o el valor predeterminado cuando el modelo no lo admite.

Supabase `ai-gateway` está desplegado como v19 ACTIVE con JWT obligatorio. La URL oficial y el Worker de producción no cambiaron. La primera solicitud autenticada desde la sesión del propietario todavía debe comprobarse en el navegador.
