# Progreso de MindCore AI Programming

## Punto de partida auditado
- Rama de producción: main.
- Alojamiento detectado: Cloudflare Worker mincoreaistudio.
- Backend Supabase: proyecto bgbbabwgmkkzpepymihe.
- Claude dejó mejoras importantes en chat móvil, tarjetas de adjuntos, extracción de contenido, selección de modelos, estados de carga y prevención de envíos duplicados.
- La rama ChatGPT está 152 commits detrás de main; no usar como base de integración.

## Fase activa
Fase 3: historial de chat y continuidad.

### Este cambio
- Añade persistencia de conversaciones y mensajes.
- Añade listado y restauración de chats en la barra lateral.
- Vincula adjuntos privados a conversación y mensaje.
- Guarda la respuesta del asistente desde ai-gateway con la clave de servicio del backend.
- Añade URL firmada al restaurar archivos del bucket privado.

### Pendiente antes de producción
- Revisar y fusionar el PR.
- Aplicar la migración SQL indicada.
- Desplegar ai-gateway actualizada.
- Confirmar el secreto de servicio en la función.
- Realizar prueba E2E con dos cuentas para verificar aislamiento RLS.
- Verificar la restauración de imágenes, documentos, audio, vídeo y código en móvil y escritorio.

## No declarado como terminado
La persistencia no se considera probada en producción hasta completar la migración, el despliegue de la función y la prueba E2E.


## Continuación actual — 22 de diciembre de 2026

### Entregado en la rama de trabajo
- Navegación y vistas nuevas para Code Studio, AI Agents y 3D Studio.
- Code Studio incorpora editor HTML local, actualización de preview en iframe sandbox y descarga del documento.
- AI Agents envía objetivos al chat para planificación; no finge ejecutar terminal, navegador o subagentes.
- 3D Studio expone modalidades y candidatos oficiales; generación real sigue bloqueada hasta integrar y probar cada Space.
- DeepSeek V4.1 Flash-1214 sale del catálogo OpenRouter y se enruta mediante Hugging Face Inference Providers / DeepInfra desde Supabase Edge Function.
- Documentación de configuración de `HF_TOKEN` y costos actualizada.

### Pendiente antes de desplegar
- Ejecutar pruebas de navegador para Code Studio, navegación y chat.
- Configurar `HF_TOKEN` en Supabase Edge Function Secrets y realizar una llamada de prueba controlada.
- Revisar/compilar TypeScript de `ai-gateway` en el entorno Supabase antes de desplegar.
- Revisar el PR y usar la rama `feature/mindcore-next-phase`, creada desde el `main` actualizado.
- Aplicar la migración de historial con respaldo y autorización, si aún no se aplicó.
- Implementar cada adapter 3D desde `agents.md` y `gradio_api/info`; no asumir parámetros comunes.
- No fusionar ni desplegar automáticamente desde esta rama.


## Memoria controlada por el usuario — 22 de diciembre de 2026

- Conectado el CRUD de recuerdos a la tabla existente `public.memories`: alta, edición, pausa/reactivación, búsqueda y borrado.
- El listado filtra por usuario y depende de RLS; el estado local se limpia al cambiar de cuenta.
- El gateway carga solo recuerdos activos del propietario autenticado, limita el contexto y lo etiqueta como datos contextuales no confiables.
- La memoria no se crea automáticamente; el usuario decide qué guardar.
- No se creó una migración de memoria porque el esquema y las cuatro políticas RLS ya existen en Supabase.

Pendiente: probar manualmente con dos cuentas, revisar que recuerdos de una cuenta nunca aparezcan en otra y comprobar su inclusión en solicitudes reales tras desplegar ai-gateway.


## Continuación: memoria y adjuntos — 22 de diciembre de 2026

- Implementado CRUD de recuerdos personales usando la tabla Supabase existente y RLS: crear, editar, pausar/reactivar, buscar y eliminar.
- El gateway carga solo recuerdos activos de la cuenta propietaria, con límites de cantidad y longitud, y los añade como contexto no confiable a las tres rutas de proveedor.
- El estado local de memoria se limpia cuando cambia la cuenta.
- El chat ahora guarda todos los archivos adjuntos del mensaje en Storage aunque solo un subconjunto se envíe al proveedor por límites de contexto.
- DeepSeek HF queda marcado como pendiente de credenciales/prueba; no es seleccionable manualmente hasta verificarlo. El fallback automático solo lo considera si el secreto existe y el proveedor responde.

### Pendiente de producción
- Añadir `HF_TOKEN` a Supabase Edge Function Secrets y probar el adapter con una solicitud de bajo costo.
- Verificar el secreto de servicio de Supabase utilizado para persistir respuestas assistant.
- Aplicar la migración de historial tras respaldo y revisión.
- Desplegar la Edge Function después de compilarla/revisarla.
- E2E de memoria y adjuntos con dos usuarios diferentes.


## Razonamiento configurable — 22 de diciembre de 2026
- Añadido selector de cuatro niveles en el composer.
- El frontend envía `reasoningLevel` al gateway.
- Gemini 3.8 Flash y 3.5 Flash-Lite reciben `thinkingConfig.thinkingLevel` con los niveles documentados.
- Groq GPT-OSS 20B/120B y Qwen 3.8 27B reciben `reasoning_effort`; Qwen usa `reasoning_format=hidden`; GPT-OSS usa `include_reasoning=false`.
- Para Hugging Face y OpenRouter sin metadatos de soporte verificados, se conserva el default y el UI lo indica.
- "Máximo" se mapea al nivel más alto que cada proveedor admite, normalmente "high"; no implica capacidad ilimitada ni respuesta garantizada.
- El gateway devuelve nivel solicitado y aplicado. No se exponen cadenas de pensamiento privadas.

Pendiente: probar solicitudes reales con claves de proveedor y medir latencia/costo antes de considerar el control validado en producción.

 
## Fase de biblioteca privada y Code Studio — 23 de diciembre de 2026

### Completado en feature/mindcore-next-phase
- Biblioteca Mis archivos conectada a Supabase: listar registros propios, cargar hasta el límite del bucket, previsualizar tipos compatibles, descargar mediante URL firmada y eliminar objetos + metadata.
- La vista previa HTML de la biblioteca usa texto plano; no ejecuta HTML subido por usuarios.
- Limpieza de biblioteca al cambiar de identidad para evitar mezclar estado entre cuentas.
- Nuevo módulo independiente assets/js/code-studio.js para reducir acoplamiento con app.js.
- Code Studio multiparchivo con HTML, CSS y JS separados, importación, archivo nuevo, eliminación, guardado local y sincronización con Supabase Storage.
- Descarga de archivo individual y exportación de proyecto ZIP.
- Vista previa aislada con iframe sandbox y CSP; no se habilita allow-same-origin ni conectividad externa.
- README actualizado y nuevo documento docs/FILE_LIBRARY.md.
- GitHub Actions incluye validación de sintaxis del módulo Code Studio.

### Límites explícitos
- La biblioteca está limitada a 20 MiB por archivo por configuración del bucket.
- Code Studio limita cada archivo a 512 KiB y el proyecto a 2 MiB.
- Code Studio no es una terminal ni ejecuta comandos en un servidor.
- La vista previa no es un sandbox de producción; es una vista previa de navegador aislada.
- Las URLs firmadas expiran y se vuelven a crear bajo demanda.
- Las pruebas de navegador con sesiones reales siguen pendientes.

### Próximas tareas
1. Terminar CI y corregir cualquier error que aparezca.
2. Ejecutar E2E con cuenta A y cuenta B para biblioteca, memoria e historial.
3. Revisar en Preview móvil y escritorio.
4. Actualizar descripción de About del repositorio manualmente; no existe un método de edición de esa metadata en el conector actual.
5. Integrar cambios solo tras completar pruebas y revisión del PR.
6. Después, construir el orquestador persistente de AI Agents y conectar Spaces 3D con sus esquemas de API específicos.

### Infraestructura vigente
- Supabase ai-gateway v14 activa con verify_jwt=true.
- Migración chat_history_persistence aplicada como versión 20261223010515.
- Bucket user-files privado, límite 20 MiB.
- Rama de trabajo: feature/mindcore-next-phase. main permanece protegida.

 
## Inspección 3D real — 23 de diciembre de 2026
- Añadido `three-d-gateway` con autenticación JWT y allowlist de TRELLIS.2/Hunyuan3D 2.1.
- La función consulta los metadatos oficiales de Gradio en Hugging Face usando `HF_TOKEN` desde Supabase Secrets.
- Se expone una acción `inspect` que retorna nombres de endpoint, fn_index, parámetros y pistas de cuota/autenticación.
- Añadida la UI de “Verificar API del modelo” en 3D Studio y un renderer de esquemas con DOM textContent.
- Stable Fast 3D se mantiene deshabilitado hasta verificar su agents.md y esquema.
- La verificación de metadatos no lanza inferencia GPU.

Pendiente:
1. Probar la inspección desde una cuenta autenticada real.
2. Mapear los parámetros exactos que devuelvan los Spaces.
3. Implementar generación asíncrona, tabla de tareas con RLS, subida/polling, guardado del GLB/GLTF en Storage privado y visor Three.js.
4. Crear límites por usuario para cuota ZeroGPU y tamaño/formatos.
5. Implementar un orquestador AI Agents con tareas persistentes, herramientas allowlisted, diffs y aprobación; no habilitar shell hasta integrar un sandbox dedicado.
