# Auditoría de estado de MindCore AI Programming

**Última reconciliación:** 26 de diciembre de 2026  
**Repositorio:** https://github.com/Samuell-fb/Samuell-fb-MindCore-AI-Programming  
**Producción:** `main`  
**Desarrollo vigente:** `feature/mindcore-actualizaciones-futuras`  
**PR:** pendiente de abrir después de CI  
**Única URL oficial:** https://mincoreaistudio.samugithub.workers.dev/

## Resumen

MindCore mantiene HTML5/CSS/JavaScript, Supabase y Cloudflare Workers. El PR #5 de corrección de botones se integró en `main`; la rama de la Fase 3 parte de ese estado actualizado. Esta nueva rama contiene la organización de conversaciones por proyectos y el rediseño incremental, pero su frontend no está publicado aún.

## Estado funcional por módulo

| Módulo | Estado observado | Evidencia en código/infraestructura | Pendiente |
|---|---|---|---|
| Landing/workspace | Implementado; prueba visual no completada | `index.html`, `assets/css/styles.css` | Revisar Android, tablet y escritorio. |
| Auth y número de cuenta | Implementación presente; E2E pendiente | `assets/js/app.js`, `login-by-number`, Supabase Auth | Registro, confirmación, CAPTCHA, login número/correo, recuperación, logout y no enumeración. |
| CAPTCHA/Turnstile | Integración presente; flujo real no verificado en navegador | Configuración pública de site key y CAPTCHA Supabase | Ejecutar registro/login desde el hostname oficial. |
| Chat multimodelo | Parcial | `assets/js/chat-experience.js`, `assets/js/models.js`, `ai-gateway` v16 | Smoke tests por proveedor, streaming, errores, cuota, fallback y modalidad real. |
| Historial | Persistencia implementada; E2E pendiente | `public.conversations`, `public.messages`, frontend/gateway | Crear, recargar, restaurar, continuar y aislar A/B. |\n| Proyectos | Esquema aplicado; UI en rama de Fase 3 | `public.projects`, FK compuesta y RLS | Verificar CRUD y asociación con dos cuentas. |
| Memoria manual | CRUD implementado; E2E pendiente | `public.memories`, `app.js`, `ai-gateway` | Crear/editar/pausar/reactivar/borrar y comprobar contexto solo del owner. |
| Adjuntos de chat | Flujo Storage/metadata implementado; E2E pendiente | `public.user_files`, bucket privado, `chat-experience.js` | Probar carga, asociación, preview, restauración y formatos admitidos. |
| Mis archivos | CRUD implementado en la rama; E2E pendiente | `app.js`, `public.user_files`, bucket `user-files` | Probar carga, preview, descarga firmada, expiración y eliminación. |
| Code Studio | Editor multiparchivo implementado; E2E pendiente | `code-studio.js`, Storage privado, iframe sandbox | Probar sincronización, recarga, ZIP y Android/PC. No incluye terminal ni ejecución remota. |
| Skills | Catálogo integrado y biblioteca personal disponibles | `skills/catalog.json`, `skills/*/SKILL.md`, `public.skills` | Probar importación/CRUD/activación. No ejecutar scripts importados automáticamente. |
| Complementos | Catálogo/metadata | `plugins/README.md`, `public.plugins` | Conectores OAuth/API reales y scopes; ficha de catálogo no significa conexión activa. |
| AI Agents | Solo planificador asistido | `index.html`, `app.js`, `docs/AI_AGENTS.md` | Orquestador persistente, herramientas, eventos, aprobaciones, límites y sandbox. |
| 3D Studio | Inspección de esquemas | `three-d-studio.js`, `three-d-gateway` v1 | Generación, cola, persistencia, GLB/GLTF, Storage y visor Three.js. |
| Analítica/admin | No verificado como módulo operativo | No se encontró prueba E2E | Cuotas, ledger, permisos y auditoría. |

## Infraestructura verificada

### GitHub
- Repositorio canónico: `Samuell-fb/Samuell-fb-MindCore-AI-Programming`.
- Rama por defecto: `main`.
- Rama de trabajo: `feature/mindcore-next-phase`.
- PR #2: abierto como Draft, no fusionado.
- HEAD al cierre de esta reconciliación: `71dc726eaedae3bd31401db612f904174da17a7a`.
- GitHub Actions #180 para el commit previo de la rama: **SUCCESS**. Los commits documentales posteriores requieren su propia ejecución CI.
- Visibilidad observada: **pública**, de acuerdo con la decisión actual del propietario. No se requiere cambiarla.
- El texto actualizado de GitHub About se encuentra en `docs/GITHUB_ABOUT_DESCRIPTION.md`; la conexión GitHub actual no expone el permiso de administración para escribir el campo Description.

### Supabase
Proyecto `MindCore AI server`, ref `bgbbabwgmkkzpepymihe`.
Tablas revisadas en la auditoría previa: `profiles`, `conversations`, `messages`, `memories`, `user_files`, `skills`, `plugins`.
RLS habilitado en las tablas examinadas. Políticas de conversaciones, mensajes, memorias y archivos filtran por propietario. Bucket `user-files` privado; límite observado: 20 MiB por objeto.

| Edge Function | Versión activa | JWT | Estado/alcance |
|---|---:|---|---|
| `ai-gateway` | 15 | Sí | Reconoce OpenRouter Free Router y candidatos HF DeepSeek/Kimi/GLM; falta smoke test autenticado de inferencia. |
| `login-by-number` | 10 | Verificación interna | CORS con allowlist desplegado; preflight HTTP real pendiente. |
| `three-d-gateway` | 1 | Sí | Inspección de esquemas TRELLIS.2/Hunyuan3D; no genera. |
| `skills-catalog-sync` | 8 | Verificación interna/compartida | Sincronización de catálogo. |

### CORS de login-by-number: verificación

La Edge Function activa `login-by-number` v10 se leyó directamente desde Supabase, coincide exactamente con la versión del repositorio y contiene:
- `ALLOWED_ORIGINS`, incluida la URL oficial.
- Respuesta de preflight OPTIONS.
- Ningún origen comodín `*`.

Se realizó una prueba desde el navegador cargado en el origen oficial. El `fetch` cruzado resolvió y devolvió el 401 esperado para datos inválidos; no hubo error CORS. No se redeployó una versión idéntica.

### Cloudflare
- Worker de producción: `mincoreaistudio`.
- URL oficial: https://mincoreaistudio.samugithub.workers.dev/
- El último deployment consultado por API se creó el 23 de diciembre de 2026 a las 02:33 UTC.
- El frontend de la rama feature no se ha integrado en `main` ni se ha publicado al Worker oficial.

## Modelos de IA

La rama contiene y el gateway v15 reconoce:
- OpenRouter Free Router: `openrouter/free`; seleccionable, falta smoke test autenticado desde MindCore.
- DeepSeek V4.1 Flash-1214: `deepseek-ai/DeepSeek-V4.1-Flash-1214:deepinfra`.
- Kimi K3.1 Pro: `moonshotai/Kimi-K3.1-Pro:together`.
- GLM 5.3 Flash via Fireworks: `zai-org/GLM-5.3-Flash:fireworks-ai`.

Los modelos HF están añadidos al catálogo/gateway, pero su inferencia sigue pendiente de `HF_TOKEN`, verificación de ruta y llamada real. El gateway exige autorización explícita del servidor mediante `HF_INFERENCE_ALLOW_PAID=true` para las rutas que pueden generar cargos. No están anunciados como gratuitos ilimitados.

La selección automática también filtra modelos HF si la variable de autorización está apagada; la prueba estática debe proteger esta condición para evitar gasto involuntario.

## 3D Studio

`three-d-gateway` v1 consulta `agents.md`, `/gradio_api/info` y `/config` de TRELLIS.2 y Hunyuan3D 2.1. El token HF se mantiene en el servidor y la UI muestra los endpoints/parámetros que devuelve el esquema.

Esta función es de inspección: no inicia tareas GPU. No existe todavía cola persistente, estado de tarea, descarga GLB/GLTF, guardado privado de assets ni visor 3D terminado. Stable Fast 3D permanece deshabilitado mientras no se verifique su esquema.

## Seguridad ya corregida

### `public.rls_auto_enable()`
La migración `20261226001710_restrict_rls_auto_enable_execute` revocó EXECUTE a PUBLIC, anon, authenticated y service_role, conservó el event trigger `ensure_rls`, y una prueba temporal confirmó que nuevas tablas siguen recibiendo RLS. La prueba temporal se eliminó.

### Índice de mensajes
La migración `20261226003035_index_messages_user_id` añadió el índice `public.messages_user_id_idx`.

### Protección de contraseñas filtradas
Sigue deshabilitada por el plan Free observado. No se presenta como activa.

### Clave OpenRouter del HTML de referencia
El archivo HTML de chatbot adjunto contenía una clave API escrita directamente en JavaScript. Se considera comprometida y el propietario debe revocarla/rotarla en OpenRouter. No se copió al repo ni se reproduce aquí.

## Pruebas realizadas

- Inspección del repositorio, árbol de archivos, rama, PR y código principal.
- Lectura de Prompt Maestro y documentos de progreso/auditoría/arquitectura/seguridad.
- Inspección del código activo de las Edge Functions.
- Inventario de migraciones, tablas, políticas y bucket privado.
- Verificación del estado del Worker de producción.
- GitHub Actions #180 SUCCESS para el commit anterior.
- Comprobación del código CORS activo de `login-by-number` v10.

## Pruebas pendientes

- Registro/login/recuperación/logout/Turnstile desde navegador real.
- Preflight HTTP OPTIONS para login-by-number en la URL oficial.
- E2E dos cuentas A/B: chats, memorias, archivos, adjuntos, rutas Storage y Code Studio.
- Carga/preview/descarga/eliminación desde Android y escritorio.
- Smoke test por proveedor real para OpenRouter y Hugging Face.
- Generación 3D real de al menos un Space y verificación de descarga/viewer.
- Revisión visual responsive.
- CI de los commits documentales más recientes.

Esta auditoría no es certificación de seguridad ni prueba de penetración. No se usaron dos cuentas reales ni un navegador E2E autenticado.

## Acciones manuales del propietario

1. Configurar `HF_TOKEN` en Supabase Edge Function Secrets. No compartir su valor por chat.
2. Revisar saldo/precio de Hugging Face antes de permitir inferencia de pago.
3. Facilitar dos cuentas independientes para la matriz A/B, sin enviar contraseñas.
4. El propietario puede copiar el texto de `docs/GITHUB_ABOUT_DESCRIPTION.md` a About cuando disponga del acceso de edición del metadato. No se requiere cambiar la visibilidad.
5. Revocar/rotar la clave OpenRouter incrustada en el HTML de referencia adjunto.



## Fase 3 · proyectos y 3D Studio · 27 de diciembre de 2026

- `feature/mindcore-actualizaciones-futuras` es la rama permanente de desarrollo de las próximas actualizaciones y parte de `main`.
- `public.projects` y `conversations.project_id` están aplicados en Supabase; RLS owner-only y FK compuesta verificados.
- 3D Studio incorpora envío de texto a Hunyuan3D 2.1, tareas persistentes, seguimiento de cola, almacenamiento privado GLB/GLTF e interfaz de visor.
- TRELLIS.2 queda en inspección de esquema; la entrada visual no se activa en esta fase.
- `three_d_tasks` tiene RLS y cuatro políticas propias; `three_d_quota_lock` no es accesible a roles cliente; las funciones de cuota se ejecutan solo como service_role.
- El gateway requiere JWT y usa `HF_TOKEN` solo en el servidor. La cuota del token es compartida; el backend limita una tarea activa y tres envíos globales en 24 horas.
- El frontend y el backend de esta fase están en la rama. La primera generación autenticada desde la interfaz aún no se ha probado; no se afirma que un trabajo GPU haya terminado en esta sesión.
- La rama no se ha combinado en `main` y la página oficial no se ha actualizado con el nuevo frontend.
