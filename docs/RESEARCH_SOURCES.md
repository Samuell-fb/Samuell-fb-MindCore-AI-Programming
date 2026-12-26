# Fuentes oficiales de investigación de MindCore

## Modelos nuevos y disponibilidad de inferencia · 25 de diciembre de 2026
- OpenRouter Free Models: https://openrouter.ai/collections/free-models
  - El catálogo explica el precio $0 de los modelos free, su endpoint chat completions y los límites de solicitudes.
- OpenRouter Free Router: https://openrouter.ai/openrouter/free
  - El enrutador selecciona un modelo gratis compatible de los disponibles.
- OpenRouter rate limits: https://openrouter.ai/docs/api_reference/limits
  - Documenta límites diarios y por minuto para los modelos gratuitos.
- Hugging Face pricing: https://huggingface.co/docs/inference-providers/pricing
  - Las cuentas Free no reciben créditos mensuales de Inference Providers; requiere comprar créditos o actualizar a PRO.
- Kimi K3.1 Pro model card: https://huggingface.co/moonshotai/Kimi-K3.1-Pro
  - Ficha oficial del modelo y compatibilidad multimodal.
- GLM 5.3 Flash model card: https://huggingface.co/zai-org/GLM-5.3-Flash
  - Ficha oficial del modelo.
- Hugging Face Inference Providers: https://huggingface.co/docs/inference-providers/index
  - Documenta la API unificada y proveedores disponibles.


Última actualización documental: 26 de diciembre de 2026.

## Supabase

- Event Triggers: https://supabase.com/docs/guides/database/postgres/event-triggers
  - Documenta el patrón `SECURITY DEFINER` para habilitar RLS en tablas nuevas del esquema public.
- Function privileges / database security: https://supabase.com/docs/guides/database/functions
  - Las funciones tienen EXECUTE por defecto; revoca PUBLIC y roles que no deban invocarlas.
- Database Advisor 0028/0029:
  - https://supabase.com/docs/guides/observability/advisors?queryGroups=lint&lint=0029_authenticated_security_definer_function_executable
  - El hallazgo se resuelve revocando EXECUTE a PUBLIC, anon y authenticated cuando el endpoint no debe ser público.
- Leaked password protection: https://supabase.com/docs/guides/auth/password-security
  - La documentación indica que la protección de contraseñas filtradas está disponible en Pro y superior. La organización MindCore consultada se encuentra en plan Free.

## Cloudflare Workers Builds

- Git integration: https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/
- GitHub integration: https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/
- Configuration: https://developers.cloudflare.com/workers/ci-cd/builds/configuration/
  - Workers Builds conecta GitHub mediante la GitHub App instalada y autorizada. Para repositorios privados debe conservar acceso al repositorio seleccionado.
  - Los commits de ramas feature pueden producir Preview; el Preview no promueve por sí mismo a producción.

## Hugging Face / 3D

- Spaces as Agent Tools: https://huggingface.co/docs/hub/spaces-agents
- TRELLIS.2: https://huggingface.co/spaces/microsoft/TRELLIS.2/agents.md
- Hunyuan3D 2.1: https://huggingface.co/spaces/tencent/Hunyuan3D-2.1/agents.md
- ZeroGPU quotas: https://huggingface.co/docs/hub/spaces-zerogpu
- Inference Providers pricing: https://huggingface.co/docs/inference-providers/pricing

La revisión documental no equivale a llamadas reales. No se considera activado un proveedor o Space hasta completar una llamada de prueba autenticada, revisar coste/cuota y validar el resultado.


## Fuentes oficiales verificadas · 26 de diciembre de 2026
- Supabase Storage: archivos en buckets privados y URLs firmadas temporales: https://supabase.com/docs/guides/storage/serving/downloads
- Supabase Storage access control: las operaciones sobre buckets privados están gobernadas por RLS y los enlaces firmados conceden acceso durante su vigencia: https://supabase.com/docs/guides/storage/security/access-control
- Supabase RLS: el uso de claves secretas puede omitir las políticas y debe limitarse a servidores: https://supabase.com/docs/guides/database/postgres/row-level-security
- Hugging Face Spaces API: cada Space Gradio expone endpoints de API, y el patrón REST recomendado utiliza cola/event ID y polling: https://huggingface.co/docs/hub/spaces-api-endpoints
- Hugging Face Spaces as Agent Tools: autenticación de Spaces mediante X-HF-Authorization y carga previa de ficheros para endpoints que los reciben: https://huggingface.co/docs/hub/spaces-agents

Estas fuentes explican mecanismos generales. No prueban que los Spaces específicos integrados en MindCore hayan completado una generación; ese resultado debe medirse con una tarea real antes de activar la función.
