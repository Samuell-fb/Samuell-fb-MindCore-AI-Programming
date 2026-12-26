# Fuentes oficiales de investigación de MindCore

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
