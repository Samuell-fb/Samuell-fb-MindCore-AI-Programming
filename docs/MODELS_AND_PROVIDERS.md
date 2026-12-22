# Modelos y proveedores MindCore

Última revisión técnica: 22 de diciembre de 2026.

## Arquitectura

El navegador envía el identificador público del modelo a `ai-gateway`. El gateway valida la sesión de Supabase, comprueba el modelo permitido, carga adjuntos privados autorizados y llama al proveedor con un secreto de servidor. Nunca colocar tokens en HTML, JavaScript público ni localStorage.

## DeepSeek movido a Hugging Face

- Modelo: `deepseek-ai/DeepSeek-V4.1-Flash-1214`
- Provider: `deepinfra`
- API route: Hugging Face Inference Providers, OpenAI-compatible Chat Completions.
- Modelo público: `deepseek-ai/DeepSeek-V4.1-Flash-1214:deepinfra`
- Secreto: `HF_TOKEN` en Supabase Edge Function Secrets.
- Endpoint: `https://router.huggingface.co/v1/chat/completions`.
- Modalidades listadas por la ficha: texto e imagen.
- Contexto listado por el catálogo: 1,048,576 tokens.
- Precio de referencia visible al consultar: US$0.10/1M tokens entrada y US$0.29/1M tokens salida vía DeepInfra. Confirmar precio actual al utilizar.

El modelo ha sido retirado de la lista de OpenRouter de MindCore. Otros modelos OpenRouter continúan en ese proveedor. Hugging Face Inference Providers no es ilimitado ni gratuito por defecto: las cuentas Free no tienen créditos mensuales incluidos según la documentación de precios consultada.

## Estado de conexión

El adaptador de Hugging Face está preparado en el gateway, pero no se ha desplegado ni probado con una clave real. El catálogo solo permite usarlo cuando exista `HF_TOKEN` y el gateway esté desplegado. Hasta entonces no prometer resultados de una llamada real.

## Modelos 3D

Los candidatos de Spaces son:
- Microsoft TRELLIS.2: https://huggingface.co/spaces/microsoft/TRELLIS.2
- Tencent Hunyuan3D 2.1: https://huggingface.co/spaces/tencent/Hunyuan3D-2.1
- Stability AI Stable Fast 3D: https://huggingface.co/spaces/stabilityai/stable-fast-3d

No son chat-completion models ni deben añadirse al selector de chat. Cada Space requiere leer `agents.md` y `gradio_api/info`, confirmar parámetros, workflow, formato de archivos, autorización y cuota ZeroGPU. En este momento los adapters 3D no están implementados.
