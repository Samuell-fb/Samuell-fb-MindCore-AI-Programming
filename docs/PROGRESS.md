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
- La verificación SQL confirmó RLS, cuatro políticas de tareas, lock privado, permiso RPC para service_role y ausencia de EXECUTE para authenticated.
- 3D Studio tiene flujo de texto a 3D para Hunyuan3D 2.1, inspección dinámica, cola, seguimiento, historial, resultado privado GLB/GLTF y visor.
- TRELLIS.2 permanece en inspección; la entrada por imagen no se habilita en esta fase.
- El servicio limita el token compartido a una tarea activa y tres envíos por 24 horas, además de límites por cuenta.
- CORS de `login-by-number` v10 se comprobó desde navegador en el origen oficial; el 401 de credenciales inválidas llegó a la función sin error CORS.
- La versión 2 de `three-d-gateway` está en la rama. Debe pasar CI y desplegarse a Supabase antes de la primera aceptación.
- No se ha fusionado esta rama en `main`, desplegado el Worker de producción ni cambiado la URL oficial.

## Pendiente

- CI del último commit y correcciones si fueran necesarias.
- Desplegar/verificar `three-d-gateway` v2.
- Ejecutar la primera generación GPU autenticada y validar el archivo final.
- E2E de aislamiento con dos cuentas reales.
- Revisión en Android y escritorio tras el merge del propietario.
