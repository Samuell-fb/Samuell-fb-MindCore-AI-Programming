# Progreso de MindCore AI Programming

## Fase 3 · Proyectos, diseño y 3D Studio · 27 de diciembre de 2026

- Se creó la rama permanente `feature/mindcore-actualizaciones-futuras` directamente desde el `main` vigente.
- Se revisó el Prompt Maestro y los documentos de arquitectura, auditoría, seguridad, despliegue, historial y pruebas.
- Se añadió organización por proyectos sin alterar los chats existentes.
- Se aplicó `20261227012000_projects_workspace`: Proyectos con RLS owner-only y relación compuesta de propietario para conversaciones.
- La interfaz de Proyectos permite crear, buscar, renombrar, seleccionar, archivar y reactivar espacios.
- Las nuevas conversaciones guardan `project_id`; al abrir conversaciones existentes se restaura el proyecto asociado. Los chats anteriores quedan con `project_id = NULL`.
- Se aplicó `20261227013000_three_d_tasks`: tareas 3D persistentes con relaciones a proyecto y archivos del mismo propietario.
- Se aplicó `20261227014000_three_d_shared_quota`: lock global y RPCs protegidas para gestionar la cuota del HF_TOKEN compartido.
- Se aplicó `20261227015000_three_d_tasks_server_only_writes`: clientes authenticated solo leen sus tareas; la Edge Function con service_role es la única que puede crear/modificar/eliminar tareas.
- La verificación SQL confirmó RLS en tareas, una sola política SELECT owner-only, escrituras exclusivas de service_role, lock privado, permiso RPC para service_role y ausencia de EXECUTE para authenticated.
- 3D Studio consulta Hunyuan3D 2.1 y TRELLIS.2 de forma dinámica; la generación está bloqueada porque el código activo de Hunyuan no inicializa texto a 3D y TRELLIS.2 requiere imagen. La interfaz y el gateway no envían trabajos ni consumen cuota.
- TRELLIS.2 permanece en inspección; la entrada por imagen no se habilita en esta fase.
- El mecanismo de cuota compartida está preparado para una tarea activa y tres envíos por 24 horas, pero la generación está bloqueada mientras los Spaces actuales no tengan un endpoint real. No se consumen trabajos de GPU.
- CORS de `login-by-number` v10 se comprobó desde navegador en el origen oficial; el 401 de credenciales inválidas llegó a la función sin error CORS.
- La versión 3 de `three-d-gateway` está desplegada y ACTIVE en Supabase con JWT obligatorio; se verificó paridad exacta con el archivo de la rama. Devuelve 422 ante generación hasta que el proveedor habilite una ruta funcional.
- No se ha fusionado esta rama en `main`, desplegado el Worker de producción ni cambiado la URL oficial.

## Pendiente

- CI del último commit y correcciones si fueran necesarias.
- Identificar y revisar un Space fiable cuyo código activo tenga una ruta de generación realmente habilitada antes de activar GPU. No iniciar trabajos en los Spaces actuales.
- Solo entonces añadir un adaptador operativo y realizar el primer smoke test GPU autenticado.
- E2E de aislamiento con dos cuentas reales.
- Revisión en Android y escritorio tras el merge del propietario.


## Catálogo Hugging Face · 26 de diciembre de 2026

- Se amplió el registro de modelos de texto del Prompt Maestro: DeepSeek V4.1 Flash-1214, DeepSeek V4 Pro-0813, Kimi K3.1 Pro, Kimi K3, Kimi K2.6 y GLM 5.3 Flash.
- Los seis modelos usan el mismo secreto de servidor `HF_TOKEN`, mediante el adaptador común del `ai-gateway`. El mismo nombre de secreto ya lo consume `three-d-gateway`; no se crea ni se expone una segunda API key.
- Los proveedores fijados se contrastaron con el catálogo oficial de Hugging Face: DeepInfra para DeepSeek; Fireworks para Kimi K3.1 Pro y K3; DigitalOcean para Kimi K2.6; Fireworks para GLM 5.3 Flash.
- Se mantuvo el antiguo ID Kimi K3.1 Pro `:together` en el gateway como alias de compatibilidad con el frontend de producción anterior.
- GLM-5 exacto permanece visible como candidato no disponible porque no se encontró una ruta exacta publicada en Inference Providers durante esta revisión.
- Los seis IDs/provider están marcados como verificados en catálogo, no como inferencia probada desde MindCore. En la interfaz se indica que falta una prueba API real.
- La protección `HF_INFERENCE_ALLOW_PAID` sigue siendo obligatoria: el gateway devuelve 402 y excluye estos modelos de auto-routing mientras el indicador del servidor no esté en `true`.
- No se cambió el valor ni el estado de esa variable, no se leyó ni se mostró el token y no se activó consumo de inferencia pagada.
- El workflow de calidad ahora también corre con pushes a `feature/mindcore-actualizaciones-futuras`.


## Despliegue de HF text gateway · 27 de diciembre de 2026

- CI del commit integrador `6a4597596cb7a85cff79c5aa36e19cf2eb1447fb`: JavaScript syntax, regresiones, tipos de Edge Functions, GitGuardian y Workers Build **SUCCESS**.
- `ai-gateway` se desplegó en Supabase como versión **18**, ACTIVE y con `verify_jwt=true`.
- Se comprobó que el código de la función activa coincide byte por byte con `supabase/functions/ai-gateway/index.ts` de la rama permanente.
- La función activa contiene seis rutas Hugging Face de texto más el alias antiguo Kimi K3.1 Pro `:together` para compatibilidad. El enrutamiento automático incluye los seis modelos.
- El mismo secreto de servidor `HF_TOKEN` se usa por `ai-gateway` y `three-d-gateway`; el valor no se leyó ni se mostró.
- La condición `HF_INFERENCE_ALLOW_PAID` se conserva en el código y no se modificó el secreto ni se autorizó gasto.
- No se ha confirmado una respuesta real de inferencia porque requiere una sesión de usuario válida y la autorización de consumo que corresponda. La disponibilidad de una ruta en el catálogo no prueba que el secreto tenga saldo, permisos o cuota suficientes.
- `login-by-number` v10 y `three-d-gateway` v3 permanecen ACTIVE. El frontend y el Worker de producción no se desplegaron; la URL oficial sigue sin cambios.
- La rama permanente está sincronizada con `main` (0 commits detrás) y el PR #7 sigue abierto como borrador, sin conflictos de código.


## Corrección de Chat y razonamiento · 27 de diciembre de 2026

- Se corrigió el rechazo de una solicitud nueva por una fila vacía, mal formada o demasiado grande en el historial previo.
- `message-utils.ts` normaliza historial y prioriza los mensajes más recientes: hasta 20 mensajes, 12,000 caracteres por mensaje y 40,000 totales.
- Se añaden pruebas Deno para mensajes simples (`hola`), historial legado corrupto, entradas antiguas demasiado grandes, límite total y turnos consecutivos del mismo rol.
- `provider-utils.ts` clasifica errores de proveedor recuperables. En Auto se intenta el siguiente modelo ante errores HTTP 400/401/403/404/408/409/413/415/422/429/500/502/503/504 y errores temporales de red.
- Se excluye HTTP 402 de los reintentos para no convertir una autorización de pago en consumo automático. El modo manual conserva el modelo seleccionado.
- La UI explica Auto frente a selección manual y muestra el nivel de razonamiento solicitado y el realmente aplicado por el proveedor.
- CI de la revisión `672645ee41701915b9bd8ca34683b692a933a198`: JavaScript regression tests, pruebas Deno de normalizador/fallback y tipos de Edge Functions **SUCCESS**.
- `ai-gateway` desplegado como v19 ACTIVE con `verify_jwt=true`; el código activo coincide byte por byte con la rama.
- No se modificó `main`, no se desplegó el Worker del frontend y no se cambió la URL oficial.
- Falta una prueba interactiva con la sesión real del propietario para confirmar la respuesta visible en el navegador; los tests automáticos validan la normalización y el contrato, no una llamada de inferencia del usuario.
