[object Object]

## Fase 3 · Proyectos y continuidad del chat · 26 de diciembre de 2026

- Se creó la rama permanente de trabajo `feature/mindcore-actualizaciones-futuras` desde el `main` vigente.
- Se leyó el Prompt Maestro completo y se revisaron los archivos de arquitectura, auditoría, historial, modelos, seguridad, pruebas y despliegue.
- Se confirmó que el historial básico de conversaciones y mensajes ya existía en `main`; faltaba la organización por proyectos.
- Se aplicó en Supabase la migración `20261227012000_projects_workspace.sql`.
- Verificación SQL posterior: `public.projects` existe, RLS está activo, aparecen 4 políticas de propietario y existe la FK compuesta `conversations_project_owner_fkey`.
- Se añadió la vista Proyectos con creación, búsqueda, renombrado, selección, archivado y reactivación.
- Se añadió selector de proyecto al Chat. Las nuevas conversaciones capturan `project_id`; al reabrir un chat se restaura el proyecto vinculado.
- Las conversaciones existentes se conservan con `project_id = NULL`; no se movieron ni borraron datos.
- El CSS incorpora un sistema visual más profundo y consistente: superficies de vidrio, gradientes violeta/cian, estados activos y tarjetas adaptables para escritorio y móvil.
- Se corrigió la documentación de CORS: `login-by-number` v10 ya estaba desplegada y coincidía con el código de `main`. La preflight desde la URL oficial se probó en navegador y obtuvo HTTP 401 por credenciales de prueba inválidas, sin bloqueo CORS.
- No se ha fusionado la nueva rama en `main`, no se ha cambiado la URL oficial y no se ha desplegado el frontend de esta fase al Worker de producción.
- Pendiente: CI de la rama, recorrido E2E de proyectos y chat, aislamiento con dos cuentas reales y revisión visual en Android y escritorio.


## Fase 3 · 3D Studio y cuota compartida · 27 de diciembre de 2026

- Se añadió `three_d_tasks` con RLS owner-only, proyecto vinculado con FK compuesta, archivos de resultado vinculados al mismo propietario y estados persistentes.
- Se creó `three_d_quota_lock` con un único slot global para el HF_TOKEN compartido, RPCs `claim_three_d_quota`, `touch_three_d_quota` y `release_three_d_quota` con ejecución restringida a service_role.
- La verificación SQL confirmó RLS activo, cuatro políticas de tareas, lock privado, permiso de ejecución para service_role y ausencia de permiso de ejecución para authenticated.
- `three-d-gateway` en la rama incorpora inspección dinámica, envío a Hunyuan3D 2.1, cola Gradio, seguimiento, descarga del resultado GLB/GLTF y guardado privado en `user-files`.
- El HF_TOKEN permanece en Supabase Edge Function Secrets y se usa mediante `X-HF-Authorization`. No se incluye en el navegador ni en GitHub.
- El límite del token compartido es una tarea activa y tres envíos cada 24 horas para toda la instalación de MindCore; límite adicional por cuenta.
- La interfaz 3D muestra endpoint detectado, estado real, historial persistente, descarga temporal y visor GLB/GLTF.
- La generación por imagen con TRELLIS.2 queda deshabilitada en esta fase; solo se consulta su esquema. Hunyuan texto a 3D es el flujo habilitado.
- El gateway aún requiere despliegue como versión 2 en Supabase después de CI.
- La primera ejecución GPU desde una cuenta real sigue pendiente. Se necesita una sesión de usuario para validar el Space y la descarga final.
