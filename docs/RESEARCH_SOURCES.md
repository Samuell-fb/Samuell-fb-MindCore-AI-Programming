# Fuentes oficiales de investigación de MindCore

Consultadas el 22 de diciembre de 2026.

## Hugging Face Inference Providers
- Pricing and billing: https://huggingface.co/docs/inference-providers/pricing
  - La documentación vigente consultada indica que las cuentas Free no reciben créditos mensuales incluidos para Inference Providers. Se requiere comprar créditos o un plan que incluya créditos.
- Providers and model routing: https://huggingface.co/docs/inference-providers/providers
  - El proveedor se puede fijar mediante el sufijo correspondiente en el identificador del modelo.
- InferenceClient reference: https://huggingface.co/docs/huggingface.js/inference/classes/InferenceClient
  - El SDK expone `chatCompletion`; este gateway usa la ruta REST OpenAI-compatible publicada por Hugging Face.
- DeepSeek V4.1 Flash-1214: https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214?inference_api=true&inference_provider=deepinfra
  - El catálogo muestra DeepInfra como proveedor y modalidades texto/imagen. Precio de referencia consultado: US$0.10 por 1M tokens de entrada y US$0.29 por 1M tokens de salida, sujeto a cambios.

## Hugging Face Spaces / 3D
- Spaces as Agent Tools: https://huggingface.co/docs/hub/spaces-agents
  - Los Spaces compatibles publican `agents.md`, `/gradio_api/info`, carga de archivos y flujo de cola/poll.
  - Auth para Spaces: header `X-HF-Authorization: Bearer HF_TOKEN`.
- TRELLIS.2 agents.md: https://huggingface.co/spaces/microsoft/TRELLIS.2/agents.md
  - API base `https://microsoft-trellis-2.hf.space`, esquema `/gradio_api/info`, upload `/gradio_api/upload`, ejecución `/gradio_api/queue/join`, stream `/gradio_api/queue/data`.
- Hunyuan3D 2.1 agents.md: https://huggingface.co/spaces/tencent/Hunyuan3D-2.1/agents.md
  - API base `https://tencent-hunyuan3d-2-1.hf.space`, esquema `/gradio_api/info` y el flujo de cola Gradio.
- Stable Fast 3D agents.md: https://huggingface.co/spaces/stabilityai/stable-fast-3d/agents.md
  - No fue accesible durante esta revisión; no se fijaron parámetros ni endpoint.
- ZeroGPU quotas: https://huggingface.co/docs/hub/spaces-zerogpu
  - La tabla consultada indica 5 minutos GPU diarios para cuenta Free y 40 minutos para PRO, sujetos a condiciones vigentes.

## Cloudflare Workers Static Assets
- Configuration and bindings: https://developers.cloudflare.com/workers/static-assets/binding/
- Static assets: https://developers.cloudflare.com/workers/static-assets/
  - La carpeta configurada en Wrangler determina los assets publicados; `.assetsignore` permite excluir archivos internos.

## Supabase
- API keys: https://supabase.com/docs/guides/getting-started/api-keys
- Edge Function secrets: https://supabase.com/docs/guides/functions/secrets
- Row Level Security: https://supabase.com/docs/guides/database/postgres/row-level-security

La revisión documental no equivale a una prueba de llamadas reales. Ningún proveedor o Space se considera probado en producción hasta ejecutar una prueba con credenciales válidas.
