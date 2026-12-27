# Catálogo de modelos de MindCore

Última revisión documental: 27 de diciembre de 2026.

**Única URL oficial:** https://mincoreaistudio.samugithub.workers.dev/

**Importante:** un ID/provider publicado no demuestra por sí solo una inferencia exitosa desde MindCore. El primer test real necesita JWT de usuario, secreto del servidor válido, saldo/cuota del proveedor y autorización de consumo cuando corresponda.

## Modelos generales

| Proveedor | Modelo | ID de API | Estado en MindCore | Mejor uso |
|---|---|---|---|---|
| Google AI Studio | Gemini 4 Hydrogen | `gemini-4-hydrogen` | Catálogo existente; comprobar disponibilidad/cuota | Programación y tareas generales |
| Google AI Studio | Gemini 3.8 Flash | `gemini-3.8-flash` | Catálogo existente; comprobar disponibilidad/cuota | Programación y tareas generales |
| Google AI Studio | Gemini 3.5 Flash-Lite | `gemini-3.5-flash-lite` | Catálogo existente; comprobar disponibilidad/cuota | Velocidad y eficiencia |
| Groq | GPT OSS 20B | `openai/gpt-oss-20b` | Catálogo existente; sujeto a cuota | Programación general |
| Groq | Qwen 3.8 27B | `qwen/qwen3.8-27b` | Catálogo existente; sujeto a cuota | Programación y razonamiento |
| Groq | GPT OSS 120B | `openai/gpt-oss-120b` | Catálogo existente; sujeto a cuota | Análisis complejo |
| OpenRouter | GLM 5.3 Free | `z-ai/glm-5.3:free` | Sujeto a límites de modelo gratuito | Programación y agentes |
| OpenRouter | Nemotron 3 Ultra Free | `nvidia/nemotron-3-ultra-550b-a55b:free` | Sujeto a límites | Planificación y análisis |
| OpenRouter | Nemotron 3.5 Super VL | `nvidia/nemotron-3.5-super-vl:free` | Sujeto a límites | Visión y documentos compatibles |
| OpenRouter | Free Router | `openrouter/free` | El modelo concreto puede cambiar | Selección automática |

## Hugging Face Inference Providers

Los siguientes seis modelos de texto están registrados en `assets/js/models.js` y en Supabase Edge Function `ai-gateway` v18. El estado de catálogo `verified` significa que el ID y el proveedor están publicados en el catálogo, no que MindCore ya haya completado una inferencia real autenticada.

| Modelo | ID de API | Proveedor fijado | Entrada / salida por 1M tokens | Estado |
|---|---|---|---:|---|
| DeepSeek V4.1 Flash-1214 | `deepseek-ai/DeepSeek-V4.1-Flash-1214:deepinfra` | DeepInfra | US$0.10 / US$0.29 | Primera inferencia MindCore pendiente |
| DeepSeek V4 Pro-0813 | `deepseek-ai/DeepSeek-V4-Pro-0813:deepinfra` | DeepInfra | US$1.30 / US$2.60 | Primera inferencia MindCore pendiente |
| Kimi K3.1 Pro | `moonshotai/Kimi-K3.1-Pro:fireworks-ai` | Fireworks | US$1.00 / US$5.00 | Primera inferencia MindCore pendiente |
| Kimi K3 | `moonshotai/Kimi-K3:fireworks-ai` | Fireworks | US$1.50 / US$7.50 | Primera inferencia MindCore pendiente |
| Kimi K2.6 | `moonshotai/Kimi-K2.6:digitalocean` | DigitalOcean | US$0.57 / US$2.40 | Primera inferencia MindCore pendiente |
| GLM 5.3 Flash | `zai-org/GLM-5.3-Flash:fireworks-ai` | Fireworks | US$0.08 / US$0.25 | Primera inferencia MindCore pendiente |
| GLM-5 exacto | Sin ID exacto de proveedor confirmado | Ninguno confirmado | No disponible | Visible como candidato, no seleccionable |

Los precios reflejan el catálogo consultado el 26 de diciembre de 2026 y pueden cambiar. No son una promesa de uso gratuito.

### Un solo secreto para chat y 3D

- El `ai-gateway` obtiene `HF_TOKEN` del mapa de secretos de Hugging Face.
- El `three-d-gateway` lee el mismo `HF_TOKEN` para consultar Hugging Face Spaces.
- No se crea otra API key y el token nunca se expone al frontend ni se escribe en GitHub.
- El alias anterior `moonshotai/Kimi-K3.1-Pro:together` se mantiene en el gateway para compatibilidad temporal con la versión actual de producción; la rama nueva selecciona Fireworks.

### Protección de costes

- `HF_INFERENCE_ALLOW_PAID` debe ser exactamente `true` para permitir inferencia Hugging Face.
- Si no está habilitado, una selección manual HF recibe HTTP 402 y el enrutamiento automático excluye esos modelos.
- No habilitar esa variable sin revisar el saldo, los precios y la autorización del propietario.
- Las cuentas Free de Hugging Face no disponen de inferencia Inference Providers ilimitada. Pay-as-you-go y las cuotas de Spaces ZeroGPU son productos distintos.

## Niveles de razonamiento

Los niveles se aplican solo cuando el proveedor/modelo soporta el parámetro. No se exponen cadenas de pensamiento privadas.

| UI | Gemini compatible | Groq GPT-OSS/Qwen | Hugging Face / OpenRouter |
|---|---|---|---|
| Rápido | `low` o `minimal` según modelo | `low` | Predeterminado hasta validar soporte |
| Equilibrado | `medium` | `medium` | Predeterminado hasta validar soporte |
| Profundo | `high` | `high` | Predeterminado hasta validar soporte |
| Máximo | Nivel máximo admitido | `high` cuando se admite | Predeterminado hasta validar soporte |

## Fuentes oficiales
- Hugging Face Inference Providers: https://huggingface.co/docs/inference-providers/index
- Catálogo de modelos y proveedores: https://huggingface.co/inference/models
- API del Hub para proveedores: https://huggingface.co/docs/inference-providers/hub-api
- Precios: https://huggingface.co/docs/inference-providers/pricing
- Groq modelos: https://console.groq.com/docs/models
- Gemini modelos: https://ai.google.dev/gemini-api/docs/models
