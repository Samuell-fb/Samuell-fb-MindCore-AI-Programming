# Modelos y proveedores de MindCore

Última revisión documental: 25 de diciembre de 2026.

## Arquitectura

El navegador envía el identificador público del modelo y las preferencias de razonamiento a `ai-gateway`. El gateway valida la sesión de Supabase, el modelo permitido, la conversación, los adjuntos y el presupuesto de la solicitud. Las API keys viven solo en secretos del backend.

## DeepSeek movido a Hugging Face

- Modelo base: `deepseek-ai/DeepSeek-V4.1-Flash-1214`
- Proveedor: `deepinfra`
- ID de inferencia: `deepseek-ai/DeepSeek-V4.1-Flash-1214:deepinfra`
- Endpoint: `https://router.huggingface.co/v1/chat/completions`
- Secreto requerido: `HF_TOKEN`
- Estado: adaptador preparado en esta rama, no desplegado ni probado con token real.
- El catálogo lo marca como pendiente y el selector manual lo mantiene deshabilitado hasta la verificación.

Hugging Face Inference Providers no incluye créditos mensuales a cuentas Free según su tabla de precios consultada. No anunciar uso gratuito ilimitado.


## Nuevos modelos añadidos al catálogo

### OpenRouter Free Router
- Identificador: `openrouter/free`.
- Estado en MindCore: seleccionable; el ID y la ruta están documentados, pero la conexión desde la instancia no se considera probada hasta hacer una solicitud real.
- El enrutador elige un modelo gratuito disponible y puede variar el modelo concreto entre solicitudes.
- Precio de modelo: $0. OpenRouter publica límites para modelos gratuitos; el límite vigente depende de la cuenta y puede cambiar.
- Requiere el secreto existente `OPENROUTER_API_KEY` en Supabase. No se añade ninguna clave al frontend.

### Kimi K3.1 Pro mediante Hugging Face
- Identificador: `moonshotai/Kimi-K3.1-Pro:together`.
- Proveedor de inferencia identificado: Together.
- Estado: pendiente y deshabilitado en el selector hasta configurar `HF_TOKEN`, verificar créditos y ejecutar una llamada real.
- La ficha del modelo informa una ventana de contexto de 1,048,576 tokens. El uso y precio final dependen del proveedor.

### GLM 5.3 Flash mediante Hugging Face
- Identificador: `zai-org/GLM-5.3-Flash:deepinfra`.
- Proveedor de inferencia identificado: DeepInfra.
- Estado: pendiente y deshabilitado en el selector hasta configurar `HF_TOKEN`, verificar créditos y ejecutar una llamada real.
- El contexto y el coste quedan sujetos a la ficha y al proveedor activo.

### Protección de costos de Hugging Face
El gateway rechaza cualquier modelo de Hugging Face salvo que el secreto de servidor `HF_INFERENCE_ALLOW_PAID=true` esté configurado. Esa opción debe permanecer desactivada hasta que el propietario haya revisado los precios y autorizado el gasto. Nunca se pide ni almacena `HF_TOKEN` en el navegador.

El plan Free de Hugging Face no recibe créditos mensuales para Inference Providers; requiere comprar créditos o actualizar el plan. Por tanto, estos modelos no se anuncian como gratuitos.

## Niveles de razonamiento

La interfaz dispone de cuatro niveles, pero el gateway solo envía parámetros cuando el modelo y proveedor los documentan:

| UI | Gemini 3.8 Flash | Gemini 3.5 Flash-Lite | Groq GPT-OSS / Qwen 3.8 | Hugging Face / OpenRouter |
|---|---|---|---|---|
| Rápido | `low` | `minimal` | `low` | Predeterminado hasta verificar soporte |
| Equilibrado | `medium` | `medium` | `medium` | Predeterminado hasta verificar soporte |
| Profundo | `high` | `high` | `high` | Predeterminado hasta verificar soporte |
| Máximo | `high` (máximo admitido) | `high` (máximo admitido) | `high` (máximo admitido) | Predeterminado hasta verificar soporte |

### Detalles de implementación
- Gemini 3.8 Flash y Gemini 3.5 Flash-Lite reciben `generationConfig.thinkingConfig.thinkingLevel`.
- Para Gemini 3.5 Flash-Lite, Rápido se traduce a `minimal`, que es el nivel mínimo documentado.
- Groq GPT-OSS 20B/120B y Qwen 3.8 27B reciben `reasoning_effort` con `low|medium|high`.
- Qwen 3.8 27B usa `reasoning_format: "hidden"` para devolver solo la respuesta final.
- GPT-OSS no admite `reasoning_format`; el gateway envía `include_reasoning: false`.
- En modelos HF/OpenRouter sin comprobación específica, se conserva el ajuste predeterminado y la respuesta indica que no se aplicó el nivel solicitado.
- Máximo no es un nivel universal. Se traduce al nivel más alto soportado, normalmente High.
- Los niveles pueden cambiar latencia y consumo; no garantizan una respuesta correcta ni mejor.
- MindCore no presenta cadenas de pensamiento privadas. Solo informa el nivel solicitado y el nivel aplicado.

## Modelos 3D

Candidatos:
- Microsoft TRELLIS.2: https://huggingface.co/spaces/microsoft/TRELLIS.2
- Tencent Hunyuan3D 2.1: https://huggingface.co/spaces/tencent/Hunyuan3D-2.1
- Stability AI Stable Fast 3D: https://huggingface.co/spaces/stabilityai/stable-fast-3d

No se añaden al selector de chat. Cada Space requiere leer `agents.md`, `/gradio_api/info` y `/config`, comprobar parámetros, formatos, licencia y cuota. En este momento los adapters 3D reales siguen pendientes.

## Referencias oficiales
- Gemini Thinking: https://ai.google.dev/gemini-api/docs/thinking
- Groq Reasoning: https://console.groq.com/docs/reasoning
- Groq API reference: https://console.groq.com/docs/api-reference
- Hugging Face Reasoning Controls: https://huggingface.co/docs/inference-providers/guides/reasoning-controls
- Hugging Face Pricing: https://huggingface.co/docs/inference-providers/pricing
- Hugging Face Providers: https://huggingface.co/docs/inference-providers/providers
