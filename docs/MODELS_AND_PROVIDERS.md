# Modelos y proveedores de MindCore

**Revisión:** 25 de diciembre de 2026.  
**Única URL oficial del producto:** https://mincoreaistudio.samugithub.workers.dev/

## Arquitectura

El navegador envía el ID público del modelo y las preferencias al Supabase Edge Function `ai-gateway`. El gateway autentica la sesión, valida modelo, conversación y adjuntos, consulta los secretos del servidor y normaliza la respuesta. Las claves privadas nunca se colocan en HTML, JavaScript público ni localStorage.

## Catálogo de la rama feature

| Modelo | Proveedor | ID de MindCore | Estado real |
|---|---|---|---|
| Gemini 4 Hydrogen | Google AI Studio | `gemini-4-hydrogen` | Listado; comprobar disponibilidad/cuota de la API |
| Gemini 3.8 Flash | Google AI Studio | `gemini-3.8-flash` | Listado; comprobar disponibilidad/cuota de la API |
| Gemini 3.5 Flash-Lite | Google AI Studio | `gemini-3.5-flash-lite` | Listado; comprobar disponibilidad/cuota de la API |
| GPT OSS 20B / 120B | Groq | `openai/gpt-oss-20b`, `openai/gpt-oss-120b` | Listado; requiere secreto/cuota del proveedor |
| Qwen 3.8 27B | Groq | `qwen/qwen3.8-27b` | Listado; requiere secreto/cuota del proveedor |
| GLM 5.3 | OpenRouter | `z-ai/glm-5.3:free` | Listado; sujeto a límites de modelos free |
| Nemotron 3 Ultra | OpenRouter | `nvidia/nemotron-3-ultra-550b-a55b:free` | Listado; sujeto a límites de modelos free |
| Nemotron 3.5 Super VL | OpenRouter | `nvidia/nemotron-3.5-super-vl:free` | Listado; sujeto a límites de modelos free |
| OpenRouter Free Router | OpenRouter | `openrouter/free` | Seleccionable; no probado desde MindCore en una solicitud autenticada |
| DeepSeek V4.1 Flash-1214 | HF / DeepInfra | `deepseek-ai/DeepSeek-V4.1-Flash-1214:deepinfra` | Pendiente de token, ruta y prueba real |
| Kimi K3.1 Pro | HF / Together | `moonshotai/Kimi-K3.1-Pro:together` | Pendiente de token, ruta y prueba real |
| GLM 5.3 Flash | HF / Fireworks | `zai-org/GLM-5.3-Flash:fireworks-ai` | Pendiente de token, ruta y prueba real |

Los IDs HF están presentes en `assets/js/models.js` y en el allowlist de Supabase `ai-gateway` v15. Eso confirma el registro y validación del ID en el código, no que la ruta de inferencia esté disponible o ya haya respondido con éxito.

## Hugging Face Inference Providers

El servidor usa el secreto `HF_TOKEN` para el endpoint oficial unificado:
`https://router.huggingface.co/v1/chat/completions`.

IDs registrados:
- `deepseek-ai/DeepSeek-V4.1-Flash-1214:deepinfra`
- `moonshotai/Kimi-K3.1-Pro:together`
- `zai-org/GLM-5.3-Flash:fireworks-ai`

### Protección de costes

- El gateway v15 comprueba `HF_INFERENCE_ALLOW_PAID` tanto para selección manual como para candidatos automáticos.
- Si la variable no es exactamente `true`, los modelos HF se excluyen de los candidatos. La selección manual de un modelo HF se rechaza con HTTP 402.
- No modificar esta protección para hacer que una ruta de pago se active sin consentimiento del propietario.
- Las cuentas Free de Hugging Face no reciben créditos mensuales para Inference Providers según la tabla oficial de precios consultada. Créditos comprados o un plan adecuado pueden habilitar el uso; no se promete inferencia gratuita ilimitada.
- Las cuotas de Spaces ZeroGPU son un producto distinto y se miden por cuenta/día; no equivalen a créditos de Inference Providers.

### Secrets requeridos

- `HF_TOKEN`: token del servidor con permiso necesario para inferencia.
- `HF_INFERENCE_ALLOW_PAID=true`: solo después de que el propietario revise coste/cuota y autorice usar inferencia que puede generar cargos.

No enviar ni pegar `HF_TOKEN` en el chat. Debe configurarse en Supabase → Edge Functions → Secrets.

### Snapshot de precios publicados por Hugging Face

Consulta realizada el 25 de diciembre de 2026. Son precios visibles por 1 millón de tokens y pueden cambiar; se muestran para que el propietario revise el coste, no para activar consumo automático.

| Modelo | Proveedor fijado | Entrada / 1M tokens | Salida / 1M tokens |
|---|---|---:|---:|
| DeepSeek V4.1 Flash-1214 | DeepInfra | US$0.10 | US$0.29 |
| Kimi K3.1 Pro | Together | US$2.00 | US$10.00 |
| GLM 5.3 Flash | Fireworks | US$0.08 | US$0.25 |

Fuentes: catálogo oficial de [DeepSeek](https://huggingface.co/inference/models?search=deepseek-ai%2FDeepSeek-V4.1-Flash-1214), [Kimi](https://huggingface.co/inference/models?search=moonshotai%2FKimi-K3.1-Pro) y [GLM 5.3 Flash](https://huggingface.co/zai-org/GLM-5.3-Flash?inference_api=true&inference_provider=fireworks-ai). Los precios finales y la disponibilidad dependen de la cuenta y pueden cambiar.

## OpenRouter Free Router

- ID: `openrouter/free`.
- Requiere `OPENROUTER_API_KEY` en Supabase.
- Escoge entre modelos gratuitos disponibles; el modelo concreto puede cambiar.
- Tiene límites del proveedor y no equivale a capacidad ilimitada.
- Está en el catálogo como seleccionable, pero falta una solicitud autenticada de humo desde la instancia MindCore.

## Niveles de razonamiento

La UI tiene cuatro opciones, pero el gateway solo transmite parámetros que el proveedor/modelo soporte:

| UI | Gemini compatible | Groq GPT-OSS/Qwen | Hugging Face / OpenRouter |
|---|---|---|---|
| Rápido | `low` o `minimal` según modelo | `low` | Predeterminado hasta verificar soporte |
| Equilibrado | `medium` | `medium` | Predeterminado hasta verificar soporte |
| Profundo | `high` | `high` | Predeterminado hasta verificar soporte |
| Máximo | Nivel máximo admitido por el modelo | `high` cuando se admite | Predeterminado hasta verificar soporte |

Máximo no es un nivel universal. No se exponen cadenas de pensamiento privadas; MindCore solo informa el ajuste solicitado/aplicado.

## Modelos 3D (Hugging Face Spaces)

| Space | Flujo indicado por la guía | Integración actual |
|---|---|---|
| Microsoft TRELLIS.2 | Imagen a 3D / salida GLB | Inspección de esquema; no genera |
| Tencent Hunyuan3D 2.1 | Texto e imagen a 3D | Inspección de esquema; no genera |
| Stability AI Stable Fast 3D | Candidato de imagen a 3D | Deshabilitado hasta validar la guía y esquema |

`three-d-gateway` v1 lee `agents.md`, `/gradio_api/info` y `/config` de TRELLIS.2 y Hunyuan3D 2.1. No envía tareas a GPU ni crea assets. La generación requerirá mapear parámetros exactos de cada Space, carga de ficheros, Gradio queue, seguimiento, guardado privado GLB/GLTF, cuotas y pruebas reales.

## Fuentes oficiales

- Hugging Face Inference Providers: https://huggingface.co/docs/inference-providers/index
- HF Inference Providers pricing: https://huggingface.co/docs/inference-providers/pricing
- HF Providers: https://huggingface.co/docs/inference-providers/providers
- HF reasoning controls: https://huggingface.co/docs/inference-providers/guides/reasoning-controls
- Spaces as Agent Tools: https://huggingface.co/docs/hub/spaces-agents
- Spaces API endpoints: https://huggingface.co/docs/hub/spaces-api-endpoints
- TRELLIS.2 guide: https://huggingface.co/spaces/microsoft/TRELLIS.2/agents.md
- Hunyuan3D guide: https://huggingface.co/spaces/tencent/Hunyuan3D-2.1/agents.md

