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
