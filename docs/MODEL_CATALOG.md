# Catálogo de modelos de MindCore

Última revisión: 21 de diciembre de 2026.

**Importante:** un ID de modelo verificado no significa que la conexión esté activa. La inferencia real requiere desplegar `ai-gateway` en Supabase y configurar el secreto del proveedor.

| Proveedor | Modelo | ID de API | Contexto publicado | Mejor uso |
|---|---|---|---:|---|
| Google AI Studio | Gemini 3.8 Flash | `gemini-3.8-flash` | Consultar ficha vigente | Programación, agentes y tareas generales |
| Google AI Studio | Gemini 3.5 Flash-Lite | `gemini-3.5-flash-lite` | Consultar ficha vigente | Velocidad y eficiencia |
| Google AI Studio | Gemini 4 Hydrogen | `gemini-4-hydrogen` | Sin verificar | Pendiente de confirmación oficial |
| Groq | GPT OSS 20B | `openai/gpt-oss-20b` | 131,072 tokens | Programación y tareas generales |
| Groq | Qwen 3.8 27B | `qwen/qwen3.8-27b` | 131,072 tokens | Programación y razonamiento |
| Groq | GPT OSS 120B | `openai/gpt-oss-120b` | 131,072 tokens | Programación compleja y análisis |
| OpenRouter | GLM 5.3 (free) | `z-ai/glm-5.3:free` | 1,048,576 tokens | Programación compleja y agentes |
| OpenRouter | Nemotron 3 Ultra (free) | `nvidia/nemotron-3-ultra-550b-a55b:free` | 1,048,576 tokens | Razonamiento profundo y análisis |
| OpenRouter | Nemotron 3.5 Super VL (free) | `nvidia/nemotron-3.5-super-vl:free` | 1,048,576 tokens | Imágenes, PDFs y capturas |

## Estado de integración

- Los ocho modelos con IDs verificados aparecen en el selector.
- Gemini 4 Hydrogen queda visible pero deshabilitado: no encontré en la documentación oficial consultada una entrada que confirme `gemini-4-hydrogen`.
- Ninguna API key privada se almacena en GitHub ni en el navegador.
- Los endpoints gratuitos de OpenRouter tienen límites y disponibilidad variables. Evita enviar información privada o documentos sensibles a esos endpoints.
- El contexto máximo no garantiza que cada solicitud pueda usarlo completo. También aplican límites de salida, proveedor, cuota y plan.

## Referencias oficiales

- Groq, modelos disponibles: https://console.groq.com/docs/models
- Groq, cambios de modelo: https://console.groq.com/docs/deprecations
- Google Gemini API, modelos: https://ai.google.dev/gemini-api/docs/models
- OpenRouter, GLM 5.3: https://openrouter.ai/z-ai/glm-5.3:free
- OpenRouter, Nemotron 3 Ultra: https://openrouter.ai/nvidia/nemotron-3-ultra-550b-a55b:free
- OpenRouter, Nemotron 3.5 Super VL: https://openrouter.ai/nvidia/nemotron-3.5-super-vl:free
