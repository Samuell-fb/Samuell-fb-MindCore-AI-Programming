/* Verified provider model IDs. Update this file when providers publish new IDs. */
window.MINDCORE_MODELS = Object.freeze([
  { key: "gemini-3.8-flash", name: "Gemini 3.8 Flash", provider: "Google AI Studio", providerKey: "gemini", apiModelId: "gemini-3.8-flash", status: "verified", description: "Gemini Flash actual para programación y tareas generales." },
  { key: "gemini-3.5-flash-lite", name: "Gemini 3.5 Flash-Lite", provider: "Google AI Studio", providerKey: "gemini", apiModelId: "gemini-3.5-flash-lite", status: "verified", description: "Opción ligera para respuestas rápidas." },
  { key: "gpt-oss-20b", name: "GPT OSS 20B", provider: "Groq", providerKey: "groq", apiModelId: "openai/gpt-oss-20b", status: "verified", description: "Modelo abierto de razonamiento de 20B." },
  { key: "gpt-oss-120b", name: "GPT OSS 120B", provider: "Groq", providerKey: "groq", apiModelId: "openai/gpt-oss-120b", status: "verified", description: "Modelo abierto de razonamiento de 120B." },
  { key: "qwen-3.8-27b", name: "Qwen 3.8 27B", provider: "Groq", providerKey: "groq", apiModelId: "qwen/qwen3.8-27b", status: "verified", description: "Modelo multimodal Qwen de 27B con visión y razonamiento." },
  { key: "gemini-4-hydrogen", name: "Gemini 4 Hydrogen", provider: "Google AI Studio", providerKey: "gemini", apiModelId: null, status: "needs-verification", description: "Nombre solicitado. No se encontró un ID oficial verificable; permanece desactivado hasta confirmar su identificador." }
]);