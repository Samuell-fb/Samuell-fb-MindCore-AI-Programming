/* MindCore provider catalog. IDs are provider API identifiers, not display aliases. */
window.MINDCORE_MODELS = Object.freeze([
  {
    key: "gemini-4-hydrogen",
    name: "Gemini 4 Hydrogen",
    provider: "Google AI Studio",
    providerKey: "gemini",
    apiModelId: "gemini-4-hydrogen",
    status: "verified",
    description: "Modelo Gemini que ya fue probado por el propietario del proyecto.",
    useCase: "Programación y uso general",
    contextLabel: "Según la ficha del proveedor"
  },
  {
    key: "gemini-3.8-flash",
    name: "Gemini 3.8 Flash",
    provider: "Google AI Studio",
    providerKey: "gemini",
    apiModelId: "gemini-3.8-flash",
    status: "verified",
    description: "Modelo Flash para ingeniería de software, agentes y tareas generales.",
    useCase: "Programación, agentes y tareas generales",
    contextLabel: "Según la ficha del proveedor"
  },
  {
    key: "gemini-3.5-flash-lite",
    name: "Gemini 3.5 Flash-Lite",
    provider: "Google AI Studio",
    providerKey: "gemini",
    apiModelId: "gemini-3.5-flash-lite",
    status: "verified",
    description: "Opción ligera para respuestas rápidas y cargas de trabajo de alto volumen.",
    useCase: "Velocidad y eficiencia",
    contextLabel: "Según la ficha del proveedor"
  },
  {
    key: "gpt-oss-20b",
    name: "GPT OSS 20B",
    provider: "Groq",
    providerKey: "groq",
    apiModelId: "openai/gpt-oss-20b",
    status: "verified",
    description: "Modelo abierto de razonamiento de 20B para programación y asistencia general.",
    useCase: "Programación y tareas generales",
    contextLabel: "131,072 tokens"
  },
  {
    key: "qwen-3.8-27b",
    name: "Qwen 3.8 27B",
    provider: "Groq",
    providerKey: "groq",
    apiModelId: "qwen/qwen3.8-27b",
    status: "verified",
    description: "Modelo multimodal de 27B para programación, razonamiento y análisis visual.",
    useCase: "Programación y razonamiento",
    contextLabel: "131,072 tokens",
    modalities: ["text", "image"]
  },
  {
    key: "gpt-oss-120b",
    name: "GPT OSS 120B",
    provider: "Groq",
    providerKey: "groq",
    apiModelId: "openai/gpt-oss-120b",
    status: "verified",
    description: "Modelo abierto de razonamiento de 120B para solicitudes complejas.",
    useCase: "Programación compleja y análisis",
    contextLabel: "131,072 tokens"
  },
  {
    key: "glm-5.3-free",
    name: "GLM 5.3",
    provider: "OpenRouter · Free",
    providerKey: "openrouter",
    apiModelId: "z-ai/glm-5.3:free",
    status: "verified",
    description: "Razonamiento orientado a ingeniería de software compleja y agentes de larga duración.",
    useCase: "Programación compleja y agentes",
    contextLabel: "1,048,576 tokens",
    priceLabel: "Gratis con límites"
  },
  {
    key: "nemotron-3-ultra-free",
    name: "Nemotron 3 Ultra",
    provider: "OpenRouter · Free",
    providerKey: "openrouter",
    apiModelId: "nvidia/nemotron-3-ultra-550b-a55b:free",
    status: "verified",
    description: "Razonamiento y orquestación para planificación, análisis y flujos de agentes.",
    useCase: "Razonamiento profundo y análisis",
    contextLabel: "1,048,576 tokens",
    priceLabel: "Gratis con límites"
  },
  {
    key: "nemotron-3.5-super-vl-free",
    name: "Nemotron 3.5 Super VL",
    provider: "OpenRouter · Free",
    providerKey: "openrouter",
    apiModelId: "nvidia/nemotron-3.5-super-vl:free",
    status: "verified",
    description: "Modelo multimodal que admite texto, imágenes, documentos, capturas y video.",
    useCase: "Imágenes, PDFs y capturas",
    contextLabel: "1,048,576 tokens",
    priceLabel: "Gratis con límites",
    modalities: ["text", "image", "video", "document"]
  },
  {
    key: "deepseek-v4-flash-free",
    name: "DeepSeek V4 Flash",
    provider: "OpenRouter · Free",
    providerKey: "openrouter",
    apiModelId: "deepseek/deepseek-v4-flash:free",
    status: "verified",
    description: "Modelo eficiente para programación, razonamiento y tareas de agentes.",
    useCase: "Programación y respuestas rápidas",
    contextLabel: "1,048,576 tokens",
    priceLabel: "Gratis con límites"
  }
]);
