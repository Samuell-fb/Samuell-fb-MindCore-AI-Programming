# Plan de pruebas MindCore

## Validación estática realizada en la rama feature
- JavaScript de `assets/js/app.js`: sintaxis validada con V8.
- JavaScript de `assets/js/chat-experience.js`: sintaxis validada con V8.
- JavaScript de `assets/js/models.js`: sintaxis validada con V8.
- `assets/js/brand-logos.js`: sintaxis validada con V8.
- Verificación de presencia de vistas Code Studio, AI Agents y 3D Studio.
- Verificación de que el DeepSeek antiguo de OpenRouter ya no aparece en el gateway ni en el catálogo.
- TypeScript de `ai-gateway`: revisión estática de cambios realizada; falta `deno check`/compilación de Edge Function en el entorno Supabase.

## Pruebas pendientes
### Frontend
- Abrir Preview en Android y escritorio.
- Navegar entre todas las vistas.
- Editar HTML, actualizar iframe preview con scripts bloqueados y permitidos, descargar el archivo.
- Pedir un plan de agente desde la vista Agents y comprobar que el chat se abre.

### Auth y RLS
- Registrar, confirmar correo, iniciar sesión por número/correo, recuperar contraseña, cerrar sesión.
- Verificar Turnstile en hostname `workers.dev`.
- Con dos cuentas distintas comprobar que no se leen chats, archivos, Skills, memorias ni assets entre propietarios.

### Chat y adjuntos
- Crear conversación, enviar mensaje, recargar y restaurar historial.
- Subir PNG/PDF/ZIP/HTML, comprobar límites, preview, URL firmada y descarga.
- Confirmar que un archivo desconocido se conserva sin afirmar que fue leído.
- Crear un archivo real desde IA, descargarlo y comparar hash cuando el pipeline de salida exista.

### Modelos
- Probar cada proveedor configurado con una solicitud de prueba.
- Probar errores 401, 402, 403, 429 y 5xx.
- Confirmar fallback, modelo/proveedor real y costos.
- Para Hugging Face, añadir `HF_TOKEN` y realizar una petición controlada a DeepInfra.

### 3D
- Consultar `agents.md`, `gradio_api/info` y `config` para cada Space.
- Cargar imagen de prueba, iniciar tarea, seguir estado y descargar GLB.
- Abrir archivo en el visor y verificar en otra sesión.

### Producción
- No fusionar PR hasta revisar migraciones y pruebas.
- Aplicar migraciones con respaldo.
- Desplegar Edge Function, revisar logs y después fusionar/desplegar Worker.


## Memoria
- Crear un recuerdo y confirmar que aparece al recargar.
- Editar título, contenido y categoría.
- Pausar uno y confirmar que deja de formar parte del contexto enviado al gateway.
- Reactivar y confirmar su inclusión en la siguiente petición.
- Borrar y confirmar que no se vuelve a cargar.
- Con usuario B, confirmar que la lista está vacía y el ID de usuario no permite leer recuerdos de usuario A.
- Confirmar que un cambio de sesión limpia la lista anterior.

## Adjuntos y tarjetas
- Enviar más adjuntos que los que caben en el contexto del modelo, pero todos dentro de límites de carga.
- Confirmar que todos se suben al bucket privado, cada registro tiene user_id y message_id, y solo el subconjunto permitido se envía al gateway.
- Recargar el chat y verificar que todas las tarjetas se restauran con URL firmada, aunque algún archivo no haya sido enviado al modelo.


## Razonamiento por modelo
- Verificar que el selector conserva la preferencia al enviar.
- Gemini 3.8 Flash: confirmar que el gateway envía `thinkingConfig.thinkingLevel` para low/medium/high y high cuando se solicita max.
- Gemini 3.5 Flash-Lite: confirmar que low se traduce a minimal y max a high.
- Groq GPT-OSS 20B/120B y Qwen 3.8 27B: confirmar `reasoning_effort` low/medium/high; para Qwen confirmar `reasoning_format=hidden`, para GPT-OSS `include_reasoning=false`.
- OpenRouter/Hugging Face: comprobar que el UI indica modo predeterminado cuando el soporte del modelo aún no se ha verificado.
- Confirmar que no se muestran cadenas de pensamiento internas; solo nivel solicitado/aplicado.
- Probar costo, latencia, cancelación y límites para cada proveedor con cuotas reales.
