# Modelos y proveedores de MindCore

**Revisión:** 26 de diciembre de 2026.  
**Única URL oficial del producto:** https://mincoreaistudio.samugithub.workers.dev/

## Arquitectura

El navegador envía el ID público del modelo y las preferencias al Supabase Edge Function `ai-gateway`. El gateway autentica la sesión, valida modelo, conversación y adjuntos, consulta los secretos del servidor y normaliza la respuesta. Las claves privadas nunca se colocan en HTML, JavaScript público ni localStorage.

## Catálogo Hugging Face del Prompt Maestro

Los siguientes modelos están registrados en `assets/js/models.js` y en el allowlist del `ai-gateway`. Sus IDs/proveedores aparecen en el catálogo actual de Hugging Face Inference Providers. El estado `verified` de la UI significa que el ID y el proveedor están publicados en el catálogo; no significa que MindCore ya haya completado una inferencia real. La primera llamada autenticada desde MindCore sigue pendiente.

| Modelo | ID de MindCore | Proveedor fijado | Entrada / salida por 1M tokens | Estado |
|---|---|---|---:|---|
| DeepSeek V4.1 Flash-1214 | `deepseek-ai/DeepSeek-V4.1-Flash-1214:deepinfra` | DeepInfra | US$0.10 / US$0.29 | ID/proveedor verificados; prueba de API pendiente |
| DeepSeek V4 Pro-0813 | `deepseek-ai/DeepSeek-V4-Pro-0813:deepinfra` | DeepInfra | US$1.30 / US$2.60 | ID/proveedor verificados; prueba de API pendiente |
| Kimi K3.1 Pro | `moonshotai/Kimi-K3.1-Pro:fireworks-ai` | Fireworks | US$1.00 / US$5.00 | ID/proveedor verificados; prueba de API pendiente |
| Kimi K3 | `moonshotai/Kimi-K3:fireworks-ai` | Fireworks | US$1.50 / US$7.50 | ID/proveedor verificados; prueba de API pendiente |
| Kimi K2.6 | `moonshotai/Kimi-K2.6:digitalocean` | DigitalOcean | US$0.57 / US$2.40 | ID/proveedor verificados; prueba de API pendiente |
| GLM 5.3 Flash | `zai-org/GLM-5.3-Flash:fireworks-ai` | Fireworks | US$0.08 / US$0.25 | ID/proveedor verificados; prueba de API pendiente |
| GLM-5 | Sin ID de proveedor confirmado | Ninguno confirmado | No disponible | Visible, no seleccionable |

Los precios son una instantánea del catálogo consultado el 26 de diciembre de 2026 y pueden cambiar. El costo real depende de tokens, proveedor, caché y parámetros de cada solicitud. No representan consumo gratuito.

### Modelos de texto incluidos pero no activados

- DeepSeek V4.1 Flash y DeepSeek V4 Pro-0813.
- Kimi K3.1 Pro, Kimi K3 y Kimi K2.6.
- GLM 5.3 Flash.
- GLM-5 permanece visible como candidato, pero no se agrega al allowlist hasta que Hugging Face publique una ruta exacta de Inference Providers para ese ID.

## Una sola credencial Hugging Face para texto y 3D

El mismo secreto de Supabase `HF_TOKEN` se utiliza en servidor para:

- `ai-gateway`: chat de texto/imagen con el endpoint `https://router.huggingface.co/v1/chat/completions`.
- `three-d-gateway`: consultas a los Spaces de Hugging Face mediante `X-HF-Authorization`.

No se necesita una segunda API key para los modelos de texto. El valor de `HF_TOKEN` nunca debe salir de Supabase Edge Function Secrets ni enviarse al navegador.

## Protección de costes

- `ai-gateway` obtiene el nombre `HF_TOKEN` desde el mapa de secretos del proveedor `huggingface`.
- `three-d-gateway` lee el mismo secreto `HF_TOKEN` para los Spaces.
- El gateway de texto comprueba `HF_INFERENCE_ALLOW_PAID`. Si no es exactamente `true`, rechaza la selección manual Hugging Face con HTTP 402 y excluye esos modelos del enrutamiento automático.
- No activar `HF_INFERENCE_ALLOW_PAID=true` sin revisar crédito, presupuesto y autorización del propietario.
- Hugging Face indica que Inference Providers es pay-as-you-go; los créditos mensuales incluidos corresponden a planes PRO, Team y Enterprise. No se promete inferencia gratuita ilimitada. `Spaces ZeroGPU` tiene un sistema de cuota separado.

## Otras familias del catálogo

| Proveedor | Modelos | Estado |
|---|---|---|
| Google AI Studio | Gemini 4 Hydrogen, Gemini 3.8 Flash, Gemini 3.5 Flash-Lite | Según disponibilidad y límites de la API |
| Groq | GPT OSS 20B, GPT OSS 120B, Qwen 3.8 27B | Según disponibilidad y límites de Groq |
| OpenRouter | GLM 5.3 Free, Nemotron 3 Ultra Free, Nemotron 3.5 Super VL, OpenRouter Free Router | Sujetos a cuota y disponibilidad |

## Niveles de razonamiento

La UI tiene cuatro opciones, pero el gateway solo transmite parámetros que el proveedor/modelo soporte:

| UI | Gemini compatible | Groq GPT-OSS/Qwen | Hugging Face / OpenRouter |
|---|---|---|---|
| Rápido | `low` o `minimal` según modelo | `low` | Predeterminado hasta verificar soporte |
| Equilibrado | `medium` | `medium` | Predeterminado hasta verificar soporte |
| Profundo | `high` | `high` | Predeterminado hasta verificar soporte |
| Máximo | Nivel máximo admitido por el modelo | `high` cuando se admite | Predeterminado hasta verificar soporte |

Máximo no es un nivel universal. No se exponen cadenas de pensamiento privadas; MindCore solo informa el ajuste solicitado/aplicado.

## Fuentes oficiales consultadas

- Hugging Face Inference Providers: https://huggingface.co/docs/inference-providers/index
- Lista de modelos/proveedores: https://huggingface.co/inference/models
- Hub API para enumerar modelos por proveedor: https://huggingface.co/docs/inference-providers/hub-api
- DeepSeek V4.1 Flash: https://huggingface.co/inference/models?search=deepseek-ai%2FDeepSeek-V4.1-Flash-1214
- DeepSeek V4 Pro-0813: https://huggingface.co/inference/models?search=deepseek-ai%2FDeepSeek-V4-Pro-0813
- Kimi K3.1 Pro: https://huggingface.co/inference/models?search=moonshotai%2FKimi-K3.1-Pro
- Kimi K3 y K2.6: https://huggingface.co/inference/models
- GLM 5.3 Flash: https://huggingface.co/inference/models?search=zai-org%2FGLM-5.3-Flash

Los registros del catálogo y los precios no sustituyen una llamada autenticada de prueba desde MindCore. La prueba API debe confirmar que el secreto existe, que el proveedor permite la solicitud, que hay cuota/saldo y que se recibe una respuesta válida. El gateway activo es v18; conserva la autorización `HF_INFERENCE_ALLOW_PAID` antes de enviar solicitudes que pueden generar cargos.
