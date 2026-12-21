# ai-gateway

Edge Function que recibe mensajes de un usuario autenticado y los enruta a Google AI Studio, Groq u OpenRouter según una lista permitida de IDs de modelo.

## Modelos admitidos

- Google AI Studio: `gemini-3.8-flash`, `gemini-3.5-flash-lite`
- Groq: `openai/gpt-oss-20b`, `openai/gpt-oss-120b`, `qwen/qwen3.8-27b`
- OpenRouter: `z-ai/glm-5.3:free`, `nvidia/nemotron-3-ultra-550b-a55b:free`, `nvidia/nemotron-3.5-super-vl:free`

Gemini 4 Hydrogen no se admite porque el ID `gemini-4-hydrogen` permanece sin verificación oficial.

## Secretos

- `GEMINI_API_KEY`
- `GROQ_API_KEY`
- `OPENROUTER_API_KEY`

Agrega cada uno en Supabase → Edge Functions → Secrets. La clave `MINDCORE_SITE_URL` es opcional y solo sirve para enviar el encabezado de referencia recomendado por OpenRouter.

## Seguridad y límites iniciales

- Desplegar con `verify_jwt = true`.
- La función verifica que la sesión corresponda a una cuenta de Supabase Auth.
- El ID de modelo se valida contra una lista fija. El navegador no puede solicitar cualquier endpoint.
- Solo acepta mensajes de texto con los roles `user` y `assistant`.
- Máximo 20 mensajes, 12,000 caracteres por mensaje y 40,000 caracteres en total.
- Salida máxima inicial: 1,200 tokens.
- No procesa todavía imágenes, archivos ni PDFs adjuntos. La integración multimodal requiere carga/lectura de archivos y validación aparte.
- Los secretos no se devuelven al navegador ni se incluyen en mensajes de error.

## Request

```json
{
  "model": "openai/gpt-oss-20b",
  "messages": [
    { "role": "user", "content": "Explícame este fragmento de JavaScript." }
  ]
}
```

## Estado

El código está guardado en GitHub, pero aún no se ha desplegado en Supabase. Antes de activarlo:
1. Agrega las tres API keys a los secretos.
2. Despliega la función con JWT obligatorio.
3. Prueba cada proveedor con una cuenta autenticada y revisa sus cuotas.
4. Activa `aiGatewayEnabled` en la configuración pública solo después de superar las pruebas.
