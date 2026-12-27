# Auditoría de estado de MindCore AI Programming

**Fecha:** 27 de diciembre de 2026  
**Repositorio:** https://github.com/Samuell-fb/Samuell-fb-MindCore-AI-Programming  
**Producción:** `main`  
**Rama permanente de desarrollo:** `feature/mindcore-actualizaciones-futuras`  
**Única URL oficial:** https://mincoreaistudio.samugithub.workers.dev/

## Resumen

El PR #5 de corrección de botones se integró previamente en `main`. La rama permanente de Fase 3 parte de ese `main` y contiene Proyectos, asociación de conversaciones, rediseño responsive y flujo de texto a 3D con Hunyuan3D 2.1. Su frontend aún no está publicado en producción.

## Estado por módulo

| Módulo | Estado de esta fase | Pendiente |
|---|---|---|
| Landing, dashboard y navegación | UI revisada y ampliada | Revisión real en Android, tablet y escritorio |
| Auth y número de cuenta | Código en producción; CORS verificado | Login/registro válidos, Turnstile, recuperación y logout |
| Chat multimodelo | Gateway v16 | Smoke test real por proveedor |
| Historial y memoria | Persistencia existente; integración con proyectos añadida | Recarga y aislamiento A/B |
| Proyectos | Esquema aplicado en Supabase; UI en rama | CRUD y asociación con dos cuentas |
| Mis archivos y adjuntos | Implementación existente | E2E carga, vista previa, descarga, borrado y aislamiento |
| Code Studio | Editor multiparchivo existente | E2E guardado/recarga, preview, ZIP, Android y PC |
| Skills y complementos | Catálogo y biblioteca existentes | Validar CRUD; OAuth sigue parcial |
| AI Agents | Planificador asistido | Orquestador real aún no implementado |
| 3D Studio | Inspección de Spaces; tareas y cuota privadas preparadas; generación bloqueada por el proveedor | Confirmar alternativa de generación fiable y probarla con cuota controlada |
| TRELLIS.2 | Inspección dinámica de esquema | Entrada visual deshabilitada en esta fase |

## Supabase verificado

Proyecto ref: `bgbbabwgmkkzpepymihe`.

Migraciones aplicadas:
- `20261227012000_projects_workspace`
- `20261227013000_three_d_tasks`
- `20261227014000_three_d_shared_quota`

Verificaciones SQL:
- `public.projects`: RLS activo, cuatro políticas owner-only.
- `conversations.project_id`: FK compuesta `(project_id,user_id)`, limitada al propietario.
- `public.three_d_tasks`: RLS activo, una política SELECT owner-only y escrituras reservadas a service_role; FK compuestas para proyecto y archivos.
- `public.three_d_quota_lock`: RLS activo; solo service_role puede ejecutar los RPC de cuota.
- `service_role` puede ejecutar `claim_three_d_quota`; `authenticated` no tiene EXECUTE.

El mecanismo de cuota está preparado para un HF_TOKEN compartido, pero la generación está bloqueada en el gateway hasta que un Space publique código con una ruta realmente operativa. No se inician trabajos ni se consume cuota.

## Edge Functions

| Función | Versión activa antes de esta fase | Estado |
|---|---:|---|
| `ai-gateway` | 16 | Activa |
| `login-by-number` | 10 | Activa; CORS allowlist |
| `three-d-gateway` | 3 | Activa; inspección dinámica; generación bloqueada con 422 hasta que un Space tenga una ruta compatible |
| `skills-catalog-sync` | 8 | Activa |

La versión 3 de `three-d-gateway` está activa en Supabase y su código coincide con el archivo de la rama. El gateway inspecciona los Spaces y devuelve 422 antes de generar si el código del proveedor no declara una ruta funcional.

## CORS de autenticación

Se leyó `login-by-number` v10 activa desde Supabase. Coincide con el repositorio, usa allowlist con el dominio oficial y no concede origen comodín.

Desde un navegador cargado en la URL oficial se hizo un fetch cruzado con cabeceras que fuerzan preflight. La solicitud llegó a la Edge Function y devolvió HTTP 401 `invalid_credentials` para credenciales deliberadamente inválidas. No hubo error CORS. Esto verifica origen/preflight, no un inicio de sesión válido.

## Publicación

- Worker oficial: `mincoreaistudio`.
- URL oficial: https://mincoreaistudio.samugithub.workers.dev/
- La rama de Fase 3 no está integrada en `main`.
- El Worker oficial no ha recibido el nuevo frontend de esta fase. El último deployment visible del Worker es anterior a esta rama.
- No se creó una URL alternativa de producto.

## Pendiente para aceptación

1. CI completo de la rama.
2. Identificar un Space de confianza cuyo código activo permita la generación 3D solicitada.
3. Solo después, implementar y probar una llamada GPU autenticada con cuota controlada.
4. E2E con dos cuentas para proyectos, chats, tareas 3D, Storage y archivos.
5. Revisar Android/escritorio en la URL oficial después del merge manual del propietario.

Esta auditoría documenta evidencias; no es certificación de seguridad ni una prueba E2E multiusuario.
