# Catálogo de modelos de MindCore

Última revisión documental: 22 de diciembre de 2026.

**Importante:** un ID listado no confirma por sí solo que el proveedor responda. La conexión real requiere secretos del servidor, cuota y una prueba desde `ai-gateway`.

| Proveedor | Modelo | ID de API | Estado en MindCore | Mejor uso |
|---|---|---|---|---|
| Google AI Studio | Gemini 3.8 Flash | `gemini-3.8-flash` | Catálogo existente; verificación de ID pendiente | Programación y tareas generales |
| Google AI Studio | Gemini 3.5 Flash-Lite | `gemini-3.5-flash-lite` | Catálogo existente; verificación de ID pendiente | Velocidad y eficiencia |
| Google AI Studio | Gemini 4 Hydrogen | `gemini-4-hydrogen` | Pendiente de confirmación oficial | No habilitar hasta verificar |
| Groq | GPT OSS 20B | `openai/gpt-oss-20b` | Catálogo existente; probar conexión | Programación general |
| Groq | Qwen 3.8 27B | `qwen/qwen3.8-27b` | Catálogo existente; probar conexión | Texto e imagen si está soportado |
| Groq | GPT OSS 120B | `openai/gpt-oss-120b` | Catálogo existente; probar conexión | Análisis complejo |
| OpenRouter | GLM 5.3 Free | `z-ai/glm-5.3:free` | Catálogo existente; sujeto a cuota | Programación y agentes |
| OpenRouter | Nemotron 3 Ultra Free | `nvidia/nemotron-3-ultra-550b-a55b:free` | Catálogo existente; sujeto a cuota | Planificación y análisis |
| OpenRouter | Nemotron 3.5 Super VL Free | `nvidia/nemotron-3.5-super-vl:free` | Catálogo existente; sujeto a cuota | Visión y documentos compatibles |
| Hugging Face / DeepInfra | DeepSeek V4.1 Flash-1214 | `deepseek-ai/DeepSeek-V4.1-Flash-1214:deepinfra` | Adapter preparado en rama feature; requiere `HF_TOKEN` y test real | Código, texto e imagen |

## DeepSeek: cambio de proveedor

El identificador DeepSeek anterior de OpenRouter se retiró de la ruta de MindCore. El nuevo adapter usa Hugging Face Inference Providers y fija DeepInfra como proveedor de inferencia.

- Model ID base: `deepseek-ai/DeepSeek-V4.1-Flash-1214`
- Provider: `deepinfra`
- Endpoint: `https://router.huggingface.co/v1/chat/completions`
- Secreto: `HF_TOKEN`
- Costos observados al consultar: US$0.10/1M tokens de entrada y US$0.29/1M tokens de salida para esta variante/provider. Verifica la tarifa actual antes de activar.

Cuentas Free de Hugging Face no reciben créditos mensuales incluidos para Inference Providers según la documentación vigente consultada. No presentarlo como uso gratuito ilimitado.

## Razonamiento

Los cuatro niveles de razonamiento deben conectarse únicamente a parámetros reales soportados por cada proveedor/modelo. Si el proveedor no expone un parámetro compatible, mostrar el modo más cercano o indicar que no se admite. No elevar tokens ni activar llamadas más caras sin informar.

## Referencias oficiales
- https://huggingface.co/docs/inference-providers/pricing
- https://huggingface.co/docs/inference-providers/providers
- https://huggingface.co/inference/models?search=deepseek-ai%2FDeepSeek-V4.1-Flash
- https://console.groq.com/docs/models
- https://ai.google.dev/gemini-api/docs/models
