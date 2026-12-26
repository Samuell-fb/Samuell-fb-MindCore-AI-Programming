# Fuentes oficiales de investigación de MindCore

**Última reconciliación:** 25 de diciembre de 2026.

## Hugging Face Inference Providers

- Pricing: https://huggingface.co/docs/inference-providers/pricing
  - Las cuentas Free no reciben créditos mensuales de Inference Providers en la tabla vigente consultada. Las opciones son créditos comprados o un plan que incluya crédito. No anunciar uso gratuito ilimitado.
- Inference Providers: https://huggingface.co/docs/inference-providers/index
  - API unificada de inferencia a través de proveedores disponibles.
- Providers: https://huggingface.co/docs/inference-providers/providers
  - Lista de proveedores/modelos compatibles y requisitos por ruta.
- Reasoning controls: https://huggingface.co/docs/inference-providers/guides/reasoning-controls
  - Los parámetros de razonamiento varían por proveedor/modelo; no enviar opciones no soportadas.

## Hugging Face Spaces / 3D

- Spaces as Agent Tools: https://huggingface.co/docs/hub/spaces-agents
  - Documenta `agents.md`, autenticación por `X-HF-Authorization` cuando corresponde, inspección de API schema, carga de archivos y flujo de ejecución Gradio.
- Spaces API endpoints: https://huggingface.co/docs/hub/spaces-api-endpoints
  - La API de Gradio expone endpoints y esquemas dinámicos. Los parámetros deben leerse desde el Space concreto.
- ZeroGPU: https://huggingface.co/docs/hub/spaces-zerogpu
  - La cuota de GPU está asociada a la cuenta/token y es limitada; no es una cuota compartida ilimitada.
- TRELLIS.2 guide: https://huggingface.co/spaces/microsoft/TRELLIS.2/agents.md
  - Guía del Space, flujo de imagen a 3D y resultado GLB; revisar parámetros actuales antes de enviar.
- Hunyuan3D 2.1 guide: https://huggingface.co/spaces/tencent/Hunyuan3D-2.1/agents.md
  - Guía del Space para workflows de texto/imagen; leer su propio esquema.
- Stable Fast 3D: https://huggingface.co/spaces/stabilityai/stable-fast-3d
  - Space candidato. No se fija endpoint ni parámetros hasta obtener guía/esquema válido.

## Model cards de modelos candidatos

- DeepSeek V4.1 Flash: https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash
- DeepSeek V4 Pro: https://huggingface.co/deepseek-ai/DeepSeek-V4-Pro-0813
- Moonshot Kimi K3: https://huggingface.co/moonshotai/Kimi-K3
- Moonshot Kimi K2.6: https://huggingface.co/moonshotai/Kimi-K2.6
- Kimi K3.1 Pro: https://huggingface.co/moonshotai/Kimi-K3.1-Pro
- GLM 5.3 Flash: https://huggingface.co/zai-org/GLM-5.3-Flash
- GLM 5: https://huggingface.co/zai-org/GLM-5

La ficha de un modelo no demuestra por sí sola que tenga un proveedor activo en Inference Providers. MindCore solo marca un modelo como probado cuando se ejecuta una solicitud real desde su backend y se confirma coste/cuota.

## OpenRouter

- Free model collection: https://openrouter.ai/collections/free-models
- Free Router: https://openrouter.ai/openrouter/free
- Rate limits: https://openrouter.ai/docs/api_reference/limits

Los modelos gratuitos dependen de cuota y disponibilidad del proveedor. `openrouter/free` selecciona un modelo gratuito que puede cambiar entre solicitudes.

## Supabase

- Auth: https://supabase.com/docs/guides/auth
- Auth CAPTCHA: https://supabase.com/docs/guides/auth/auth-captcha
- Row Level Security: https://supabase.com/docs/guides/database/postgres/row-level-security
- Storage: https://supabase.com/docs/guides/storage
- Private bucket signed downloads: https://supabase.com/docs/guides/storage/serving/downloads
- Storage access control: https://supabase.com/docs/guides/storage/security/access-control
- Edge Functions: https://supabase.com/docs/guides/functions
- Event Triggers: https://supabase.com/docs/guides/database/postgres/event-triggers
- Function privileges: https://supabase.com/docs/guides/database/functions
- Leaked password protection: https://supabase.com/docs/guides/auth/password-security

## Cloudflare Workers

- Git integration: https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/
- GitHub integration: https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/
- Workers Builds configuration: https://developers.cloudflare.com/workers/ci-cd/builds/configuration/

## Conclusión

La investigación oficial orienta la implementación, pero no reemplaza pruebas de API. No afirmar que un proveedor, modelo o Space funciona desde MindCore hasta completar una llamada autenticada real, validar modalidad, resultado, coste/cuota y almacenamiento del artefacto.


## Rutas de inferencia verificadas en el catálogo · 25 de diciembre de 2026

El catálogo oficial de Hugging Face Inference Providers muestra proveedores/precios disponibles para estos modelos:

- DeepSeek V4.1 Flash-1214: https://huggingface.co/inference/models?search=deepseek-ai%2FDeepSeek-V4.1-Flash-1214
  - DeepInfra aparece con US$0.10 entrada / US$0.29 salida por 1M tokens.
- Kimi K3.1 Pro: https://huggingface.co/inference/models?search=moonshotai%2FKimi-K3.1-Pro
  - Together aparece con US$2.00 entrada / US$10.00 salida por 1M tokens.
- GLM 5.3 Flash: https://huggingface.co/zai-org/GLM-5.3-Flash?inference_api=true&inference_provider=fireworks-ai
  - Fireworks aparece con US$0.08 entrada / US$0.25 salida por 1M tokens.

Estas tarifas son una instantánea del catálogo consultado, no precios garantizados. La disponibilidad y facturación pueden variar. MindCore mantiene los tres modelos en estado pendiente hasta configurar `HF_TOKEN` y ejecutar un smoke test real. La inferencia de HF que puede generar cargos sigue bloqueada salvo autorización explícita del servidor.
