# Auditoría de estado de MindCore AI Programming

**Inspección:** 25–26 de diciembre de 2026  
**Repositorio canónico:** https://github.com/Samuell-fb/Samuell-fb-MindCore-AI-Programming  
**Producción:** rama `main`  
**Rama de continuación:** `feature/mindcore-next-phase`  
**PR de continuación:** [#2](https://github.com/Samuell-fb/Samuell-fb-MindCore-AI-Programming/pull/2)

## Resumen ejecutivo

MindCore dispone de un frontend HTML5/CSS/JavaScript, Supabase Auth, PostgreSQL con RLS, Storage privado, Turnstile en la interfaz, catálogo de modelos, Skills, catálogo de complementos, memoria manual, historial persistente, biblioteca privada y Code Studio multiparchivo en la rama de continuación.

El PR #2 incorpora además `AI Agents` como planificador desde el chat y `3D Studio` para inspección de esquemas de Spaces. Ninguno debe presentarse como motor autónomo ni como generador 3D terminado.

La implementación de Mis archivos y Code Studio está en la rama de continuación. En esta sesión se corrigió la separación entre los archivos internos del editor y la biblioteca, y se ajustó la restauración remota para evitar mezclar archivos locales obsoletos con la copia guardada en Supabase. Se añadieron comprobaciones estáticas al workflow de GitHub Actions. También se protegió la carga asíncrona de memoria para descartar respuestas tardías de una sesión anterior al cambiar de cuenta.

La producción permanece en `main`. No se fusionó el PR ni se desplegó la rama de continuación a producción.

## Estado por función

| Función | Estado real observado | Evidencia / componentes | Pendiente |
|---|---|---|---|
| Landing y workspace | Implementado; revisión visual E2E pendiente | `index.html`, `assets/css/styles.css` | Validar móvil, tablet y escritorio en navegador. |
| Supabase Auth | Código implementado; E2E pendiente | `assets/js/app.js`, `login-by-number`, Turnstile | Probar registro, confirmación, CAPTCHA, login por correo/número, recuperación y logout. |
| Número de cuenta | Generación y consulta implementadas | `public.profiles.user_number`, `login-by-number` | Probar no enumeración y ciclo de cuenta completo. |
| Chat multimodelo | Parcial; depende de secretos, cuotas y modelos activos | `chat-experience.js`, `models.js`, `ai-gateway` v14 | Llamada real por proveedor, errores, streaming, fallback y cuotas. |
| Historial | Persistencia implementada; E2E pendiente | `public.conversations`, `public.messages`, `chat-experience.js`, `ai-gateway` | Crear, recargar, restaurar y continuar chat con sesiones reales. |
| Adjuntos de chat | Upload privado y asociación implementados en la rama | `user_files`, bucket `user-files`, `chat-experience.js` | Probar todos los formatos/tamaños admitidos y restauración en Android/PC. |
| Memoria manual | CRUD implementado; prueba de contexto real pendiente | `public.memories`, `app.js`, `ai-gateway` | Crear/editar/pausar/reactivar/borrar y probar usuario A/B. |
| Mis archivos | CRUD implementado en la rama; pruebas E2E pendientes | `app.js`, `public.user_files`, Storage privado | Probar carga, preview, descarga firmada y eliminación con cuenta real. |
| Code Studio | Editor multiparchivo implementado; ejecución E2E pendiente | `code-studio.js`, Storage `user-files` | Probar guardar/restaurar/ZIP y experiencia móvil. No incluye terminal de servidor. |
| Skills | Catálogo y biblioteca personal disponibles | `public.skills`, `skills/catalog.json` | Probar importación, activación contextual, versionado y controles. |
| Complementos | Catálogo/metadata, no conectores OAuth completos | `public.plugins` | Implementar adaptadores reales y scopes antes de anunciar conexiones. |
| AI Agents | Solo planificador asistido desde chat | `index.html`, `app.js`, `docs/AI_AGENTS.md` | Orquestador persistente, herramientas permitidas, eventos, aprobaciones y sandbox. |
| 3D Studio | Inspección de metadatos de Spaces | `three-d-studio.js`, `three-d-gateway` v1 | Generación real, cola, descarga GLB/GLTF, persistencia y visor Three.js. |
| Artefactos generados por IA | Pipeline parcial para texto/código | `ai-gateway`, `user_files` | Probar binarios reales y tarjetas de descarga. |
| Analíticas/administración | No verificado como módulo operativo | — | Definir métricas reales, cuotas y permisos de administración. |

## Infraestructura comprobada

### GitHub
- Repositorio: `Samuell-fb/Samuell-fb-MindCore-AI-Programming`.
- Rama principal: `main`.
- Rama de trabajo: `feature/mindcore-next-phase`.
- PR #2: abierto como borrador; no fusionado.
- La descripción corta de GitHub About no puede actualizarse con las acciones de GitHub disponibles en esta sesión; el texto sugerido está en `docs/GITHUB_ABOUT_DESCRIPTION.md`.
- La visibilidad observada del repositorio es **pública**. La preferencia anterior del propietario era mantenerlo privado. No se pudo cambiar la visibilidad mediante las acciones disponibles; revisar el permiso de GitHub App de Cloudflare antes del cambio manual.

### Supabase
- Proyecto `MindCore AI server`, ref `bgbbabwgmkkzpepymihe`, estado `ACTIVE_HEALTHY`, PostgreSQL 17.
- Tablas examinadas: `profiles`, `conversations`, `messages`, `memories`, `user_files`, `skills`, `plugins`.
- RLS está habilitado en las tablas examinadas.
- Políticas de `conversations`, `messages`, `memories` y `user_files` filtran por propietario.
- Bucket `user-files`: privado, límite de 20 MiB por objeto.
- Edge Functions activas: `ai-gateway` v14 (JWT requerido), `three-d-gateway` v1 (JWT requerido), `skills-catalog-sync` v8 (JWT no requerido por configuración de plataforma) y `login-by-number` v9 (JWT no requerido por configuración de plataforma). Las dos últimas deben conservar sus validaciones internas y ser incluidas en la revisión de Auth.
- Migraciones remotas registradas: `20261221155157`, `20261221161611`, `20261221185846`, `20261221190209`, `20261223010515_chat_history_persistence` y `20261226001710_restrict_rls_auto_enable_execute`.

### Cloudflare
- Worker: `mincoreaistudio`.
- URL de producción: https://mincoreaistudio.samugithub.workers.dev/
- La API de Cloudflare mostró un deployment de producción del 23 de diciembre de 2026 a las 02:33 UTC.
- Cloudflare había confirmado una Preview del PR #2 para el commit `a8ccb7db0a7af99157b24e6b8f11fd394351a2f1` el 24 de diciembre. Los commits posteriores de esta actualización necesitan su propio resultado Preview.
- No se realizó despliegue manual ni promoción a producción durante esta auditoría.

## Cambios de seguridad aplicados en esta revisión

### `public.rls_auto_enable()`
Supabase detectó que esta función `SECURITY DEFINER` permitía `EXECUTE` a `PUBLIC`, `anon`, `authenticated` y `service_role`.

Se aplicó la migración `20261226001710_restrict_rls_auto_enable_execute`:
- Revoca `EXECUTE` a `PUBLIC`, `anon`, `authenticated` y `service_role`.
- Mantiene la función propiedad de `postgres` y su atributo `SECURITY DEFINER`.
- Conserva activo el event trigger `ensure_rls`.

Verificación:
- `anon_can_execute=false`.
- `authenticated_can_execute=false`.
- `service_role_can_execute=false`.
- El event trigger `ensure_rls` sigue habilitado.
- Se creó una tabla temporal de prueba; el event trigger activó RLS correctamente y la tabla temporal se eliminó.
- Después del cambio, el Security Advisor dejó de mostrar los dos hallazgos asociados a esta función.

### Protección contra contraseñas filtradas
- Supabase aún reporta la protección desactivada.
- La organización conectada está en el plan Free.
- La documentación oficial de Supabase indica que la protección de contraseñas filtradas está disponible en Pro y superiores. No se pudo activar en el plan actual.
- No se debe presentar este control como habilitado.

### Clave de proveedor en archivo de referencia
El HTML de referencia OpenRouter cargado en la conversación contenía una clave de API en JavaScript. Se considera comprometida y debe revocarse/rotarse desde el panel de OpenRouter por el propietario. No se copió al repositorio ni se reproduce aquí.

## Cambios de producto aplicados en la rama

- Mis archivos excluye los objetos internos de `<uuid>/code-studio/`, para que los archivos del editor no aparezcan como documentos independientes en la biblioteca normal.
- Code Studio prioriza los archivos remotos recuperados de Supabase cuando existen, evitando combinar la copia remota con archivos locales obsoletos.
- Se añadieron pruebas estáticas en `tests/mindcore-static-guards.test.mjs` para vigilar separación de biblioteca, restauración remota, sandbox y aislamiento básico por propietario.
- GitHub Actions ejecuta dichas comprobaciones en Node.js 22.
- El nombre del archivo de migración de historial se alineó con la versión realmente registrada en Supabase (`20261223010515`) para evitar que el repositorio la presente como una migración pendiente duplicada.

## Pruebas realizadas y pendientes

Realizadas:
- Inspección de repositorio, PR, ramas, README, código principal, módulos Code Studio/3D, documentación y workflow.
- Inspección de tablas, políticas RLS, Storage, migraciones y Edge Functions de Supabase.
- Inspección de despliegues del Worker de Cloudflare.
- Revocación y verificación de permisos de `rls_auto_enable()`.
- Prueba temporal del event trigger de auto-RLS.

Pendientes:
- Resultado CI de los nuevos tests estáticos de este commit.
- Pruebas E2E en navegador para Auth, chat, memoria, biblioteca y Code Studio.
- Pruebas con dos cuentas reales (A/B) de chats, recuerdos, adjuntos, archivos y rutas Storage.
- Inspección visual en Android y escritorio.
- Pruebas reales de llamadas a cada proveedor de IA y a las APIs 3D desde una sesión autenticada.
- Confirmar Preview de Cloudflare para el último commit de la rama.
- Revisar y aprobar PR #2; no fusionar hasta completar las pruebas.

## Limitaciones de esta auditoría

No se usaron credenciales de prueba de dos cuentas ni un navegador E2E autenticado. La presencia de código, tablas, funciones y un build exitoso anterior no demuestra que todos los flujos funcionen de extremo a extremo. Esta auditoría no es una certificación de seguridad ni una prueba de penetración.


## Revisión correctiva adicional · 26 de diciembre de 2026

Se encontraron y corrigieron en la rama riesgos de carrera y consistencia:
- El listado de Mis archivos ya no bloquea una consulta nueva porque exista otra pendiente; las respuestas obsoletas quedan invalidadas por token de solicitud y propietario.
- Si la inserción de metadata de un archivo falla, el cliente comprueba el error y aplica una limpieza compensatoria del objeto de Storage.
- Code Studio ya no restaura archivos eliminados desde localStorage cuando una consulta remota exitosa devuelve cero archivos.
- Las lecturas de lista y apertura del historial, y el envío de adjuntos, verifican que la cuenta y la conversación sigan siendo las que iniciaron cada operación.
- login-by-number deja de permitir CORS universal en el código de la rama.
- Se añadió y verificó el índice public.messages_user_id_idx.

Las correcciones del frontend están en feature/mindcore-next-phase; la Edge Function de login todavía no se ha actualizado en producción. Las pruebas estáticas no prueban por sí solas RLS ni Storage. A/B, logout/login, recarga, enlaces firmados, Turnstile y pruebas visuales siguen pendientes.


## Resultado CI y Preview · 26 de diciembre de 2026

El commit `9dd5fe90e336f2f5fa292d68f8ef8e238448e571` pasó las ejecuciones GitHub Actions push #164 y pull_request #165. La suite incluye 11 regresiones estáticas, chequeo de sintaxis JS, pruebas Deno y `deno check` de las cuatro Edge Functions activas. Cloudflare Preview build `4f630e72-b580-4418-95fd-e63581db23ac` también terminó en SUCCESS y corresponde al mismo SHA. La prueba visual directa y E2E A/B no se pudieron realizar en este entorno y no se declaran aprobadas.


## Estado de publicación oficial y Edge Function · 26 de diciembre de 2026

La URL canónica del sitio es `https://mincoreaistudio.samugithub.workers.dev/`. El Worker de producción `mincoreaistudio` continúa en su despliegue del 23 de diciembre de 2026; el Preview de la rama no debe confundirse con esa URL. El último Preview build `b226eaa6-39b3-462b-94db-0d64bde9ace2` corresponde al commit `50ad40f2dc5d64c7d7c159c783072d7141c00041` y terminó correctamente.

La Edge Function `login-by-number` está desplegada en Supabase como versión 10 con CORS limitado a los orígenes MindCore permitidos. La revisión del inventario y del código activo confirma la versión y que ya no contiene el comodín CORS. La petición HTTP OPTIONS desde este entorno no pudo ejecutarse porque la resolución DNS al endpoint Supabase falló; por lo tanto, la preflight de red sigue sin validación externa.
