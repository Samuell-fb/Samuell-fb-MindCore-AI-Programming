# Auditoría de estado de MindCore AI Programming

Fecha de inspección: 22 de diciembre de 2026  
Repositorio: [Samuell-fb/Samuell-fb-MindCore-AI-Programming](https://github.com/Samuell-fb/Samuell-fb-MindCore-AI-Programming)  
Rama de producción inspeccionada: `main`  
Rama de continuación: `feature/chat-history-persistence`

## Resumen ejecutivo

MindCore ya tiene una base HTML5/CSS/JavaScript, Supabase Auth, PostgreSQL con RLS, Storage privado, Turnstile en la interfaz, catálogo multimodelo, Skills, complementos y una Edge Function de IA con Gemini, Groq y OpenRouter.

Claude avanzó sobre todo en la experiencia del chat, adaptación móvil, vistas previas, extracción de documentos, subida de adjuntos y selección de modelos. La limitación más importante encontrada era que el historial de chat y mensajes permanecían solo en la memoria del navegador. La rama de continuación implementa persistencia/restauración, pero requiere revisión, migración y despliegue.

## Estado por función

| Función | Estado observado en main | Evidencia | Pendiente |
|---|---|---|---|
| Landing y workspace | Parcial, UI existente | `index.html`, `assets/css/styles.css` | Revisión visual y pruebas responsive reales. |
| Supabase Auth | Código implementado, E2E no verificado | `assets/js/app.js`, `login-by-number` | Probar registro, confirmación, CAPTCHA, login por número, recuperación y logout. |
| Número de cuenta | Implementado en esquema y frontend | `profiles.user_number`, `login-by-number` | Pruebas de aislamiento y no enumeración. |
| Turnstile | Integración de frontend existente | `app.js`, `config.js` | Verificar hostname autorizado y protección real de Auth. |
| Chat multimodelo | Parcial, condicionado a claves/cuotas | `chat-experience.js`, `models.js`, `ai-gateway` | Verificar cada ID, proveedor, cuota, streaming y fallback. |
| Historial de chat | No persistente en main; propuesto en esta rama | Tablas `conversations`, `messages`; PR #1 | Revisar PR, aplicar migración, desplegar gateway y probar E2E. |
| Adjuntos de entrada | Subida privada presente en código | `chat-experience.js`, `user_files`, bucket `user-files` | Probar formatos y tamaños reales; la restauración persistente está en esta rama. |
| Lectura de adjuntos | Parcial, según formato/modelo | Extractores PDF, ZIP, Office y texto; gateway multimodal | Verificar límites y compatibilidad de cada proveedor. |
| Archivos generados por IA | No implementado como artefactos binarios completos | Gateway devuelve texto | Crear binarios reales, almacenarlos y asociarlos a mensajes. |
| Memoria | Tabla existente; UI mayormente conceptual | `public.memories`, vista `memory` | CRUD conectado y controles revisar/editar/borrar. |
| Skills | Parcialmente implementado | `public.skills`, cuatro registros integrados y biblioteca personal | Importación ZIP, versionado y activación contextual verificable. |
| Complementos | Catálogo/metadata implementados | `public.plugins`, vista y migración | Adaptadores reales, scopes y credenciales seguras. |
| DeepSeek por Hugging Face | No implementado | DeepSeek todavía aparece en OpenRouter | Verificar model card, proveedor invocable, licencia, precio y cuota antes de habilitar. |
| 3D Studio | No implementado | No se encontró flujo funcional | Integrar Space real, tareas asíncronas, visor y descarga. |
| AI Agents | No implementado como motor autónomo | No se encontró orquestador persistente | Orquestador, herramientas, colas, estados y confirmaciones. |
| Code Studio / sandbox | No implementado como entorno seguro de ejecución | No se comprobó sandbox | Editor y preview aislados primero; ejecución solo con sandbox dedicado. |
| Administración/analíticas | No verificado como módulo operativo | Sin dashboard operacional comprobado | Cuotas, auditoría y controles owner. |

## Infraestructura verificada

### GitHub
- Repositorio: `Samuell-fb/Samuell-fb-MindCore-AI-Programming`.
- Rama de producción: `main`.
- La rama `ChatGPT` estaba 152 commits detrás de `main` y sin commits propios por delante en la comparación realizada. No se utilizó como base.
- PR #1 propone la continuidad de historial en la rama `feature/chat-history-persistence`.

### Supabase
- Proyecto `bgbbabwgmkkzpepymihe`, estado observado `ACTIVE_HEALTHY`, PostgreSQL 17.
- Tablas inspeccionadas: `profiles`, `conversations`, `messages`, `memories`, `user_files`, `skills`, `plugins`.
- RLS aparece activado en las tablas inspeccionadas.
- Storage `user-files` es privado y sus políticas limitan el acceso al prefijo del UUID del propietario.
- Edge Functions activas: `login-by-number`, `skills-catalog-sync`, `ai-gateway`.

### Cloudflare
- El Worker `mincoreaistudio` está desplegado y su endpoint workers.dev está habilitado.
- No se modificó ni desplegó el Worker en esta continuación.

## Advertencias de seguridad

1. Supabase Security Advisor reporta que `public.rls_auto_enable()` es `SECURITY DEFINER` y ejecutable por `anon` y `authenticated`. No se modificó. Revisar propósito y restringir `EXECUTE` o reemplazar la función mediante migración revisable.
2. Supabase reporta que la protección contra contraseñas filtradas está desactivada. Debe revisarse/habilitarse desde Auth y probarse.
3. El HTML adicional recibido en esta conversación contiene una API key de OpenRouter incrustada en JavaScript. Debe considerarse comprometida y revocarse/rotarse en el panel del proveedor. No se incorporó al repositorio.
4. Nunca colocar secret keys de Supabase, API keys de proveedores ni `HF_TOKEN` en el navegador o en GitHub.

## Persistencia propuesta en PR #1

- Lista de chats en la barra lateral.
- Inserción de conversación y mensajes del usuario usando sesión autenticada y RLS.
- Validación de que `conversationId` pertenezca al usuario autenticado en `ai-gateway`.
- Persistencia de respuestas del asistente desde el servidor usando clave privilegiada solo en backend.
- Nuevas columnas `conversation_id`, `message_id`, `extracted_text` en `user_files`.
- Restauración de mensajes y adjuntos con URLs firmadas temporales.
- Limpieza de estado temporal al cambiar de cuenta.

**Estado:** rama/PR con código y migración creados; no se aplicó la migración en producción y no se desplegó la función ni el Worker.

## Pruebas y límites

Realizado:
- Lectura del README, frontend principal, estilos, catálogo de modelos, chat y gateway.
- Inspección de columnas, RLS, migraciones registradas, Edge Functions y bucket de Storage.
- Inspección del Worker desplegado y comparación de ramas.
- Revisión de los patches del PR.

No realizado:
- Registro/login E2E ni verificación Turnstile en navegador.
- Llamadas reales a proveedores IA.
- E2E de carga, restauración y descarga de adjuntos.
- Aplicación de la migración nueva.
- Redeploy de `ai-gateway` o Worker.
- Pruebas automatizadas ni E2E con dos cuentas.

## Próximos pasos recomendados

1. Revisar PR #1 y su migración.
2. Confirmar que `ai-gateway` dispone de `SUPABASE_SECRET_KEYS` o `SUPABASE_SERVICE_ROLE_KEY`, sin mostrar su valor.
3. Aplicar migración tras revisión y respaldo.
4. Desplegar la Edge Function.
5. Probar con dos cuentas: crear chat, adjuntar archivo, recargar, reabrir y confirmar aislamiento.
6. Conectar memoria persistente y pipeline de archivos reales generados por IA.
7. Después integrar Hugging Face y 3D Studio con pruebas de APIs vigentes.


## Continuación de interfaz y modelos (22 de diciembre de 2026)

| Área | Estado actualizado | Archivos | Verificación |
|---|---|---|---|
| Code Studio | Implementación local: editor HTML, preview aislado y descarga. No existe terminal ni sandbox de servidor. | `index.html`, `assets/css/styles.css`, `assets/js/app.js` | Pendiente de prueba en navegador real. |
| AI Agents | Planificación asistida desde el chat. No se presentan subagentes ni ejecución autónoma como activados. | `index.html`, `assets/js/app.js` | La acción abre el chat y envía el objetivo al gateway existente; requiere cuenta y proveedor configurado. |
| 3D Studio | UI de workflows y catálogo de Spaces candidatos. No hay generación 3D activada. | `index.html`, `assets/css/styles.css`, `assets/js/app.js` | Links oficiales y estado pendiente; no se envían jobs a Spaces desde esta vista. |
| DeepSeek por Hugging Face | Adaptador de chat server-side añadido a `ai-gateway`; sustituye el identificador DeepSeek de OpenRouter. | `assets/js/models.js`, `supabase/functions/ai-gateway/index.ts` | Código no desplegado ni probado con token real. Requiere `HF_TOKEN`. |
| Cloudflare | `wrangler.jsonc` y `.assetsignore` están presentes en la rama. | Raíz del repositorio | Producción main ya desplegó configuración anterior; el siguiente despliegue depende de merge autorizado. |

No se considera probado en producción ningún módulo de esta continuación. La generación 3D sigue pendiente de adapters Space específicos y prueba real de cada esquema.


## Memoria manual conectada (22 de diciembre de 2026)

La tabla `public.memories` fue inspeccionada directamente en Supabase. Contiene `label`, `content`, `category`, `is_active`, `created_at` y `updated_at`, con RLS de SELECT/INSERT/UPDATE/DELETE limitada al propietario mediante `auth.uid() = user_id`.

En la rama `feature/mindcore-next-phase`:
- El panel permite crear y editar recuerdos explícitamente.
- Cada recuerdo se puede pausar/reactivar y eliminar.
- La lista tiene búsqueda y se limpia al cambiar de cuenta.
- `ai-gateway` carga hasta 12 recuerdos activos del mismo usuario, con un límite agregado de contexto, y los añade como información contextual no confiable a los proveedores.

No existe captura automática de recuerdos, ni inferencia que guarde datos por sí sola. No se almacenan automáticamente datos sensibles. Falta prueba E2E con dos cuentas y probar el comportamiento con una Edge Function desplegada.


## Memoria controlada y pipeline de adjuntos (continuación)

### Memoria
La tabla `public.memories` fue consultada directamente en el proyecto Supabase activo:
- columnas: `id`, `user_id`, `label`, `content`, `category`, `is_active`, `created_at`, `updated_at`;
- RLS habilitado;
- políticas `memories_select_own`, `memories_insert_own`, `memories_update_own`, `memories_delete_own`, restringidas a `auth.uid() = user_id`.

En `feature/mindcore-next-phase` el panel incluye crear, editar, pausar/reactivar, buscar y eliminar recuerdos. El gateway consulta hasta 12 recuerdos activos del usuario autenticado y limita el contexto agregado. La memoria solo se guarda por acción explícita del usuario y se trata como contexto no confiable.

### Adjuntos
El chat ahora realiza dos operaciones:
1. Sube al gateway solo el subconjunto seleccionado por límite de contexto/modelo.
2. Sube y registra también cualquier otro adjunto de ese mismo mensaje para que la tarjeta pueda persistirse y asociarse al mensaje.

La segunda carga omite los archivos ya subidos y usa su metadata existente; evita que se muestren archivos locales que nunca llegaron a Storage.

### Validación actualizada
- V8 parse: app.js, chat-experience.js, models.js, brand-logos.js — PASS.
- Comprobaciones estáticas: vistas nuevas, CRUD de memoria, consulta de recuerdos activos, adaptador Hugging Face y retirada de DeepSeek de OpenRouter — PASS.
- No realizado: pruebas de navegador, llamada real a HF, compilación Deno/TypeScript del gateway, migración de historial, despliegue de Edge Function, pruebas E2E con dos cuentas.

 
## Auditoría vigente: biblioteca privada y Code Studio — 23 de diciembre de 2026

Esta sección sustituye las afirmaciones históricas de las auditorías previas. Las entradas anteriores describen el estado de fases anteriores, no el estado actual.

### Estado actual de infraestructura
- Supabase project: bgbbabwgmkkzpepymihe.
- Migración chat_history_persistence aplicada y registrada por Supabase como 20261223010515.
- Edge Function ai-gateway activa en versión 14 con verify_jwt = true.
- El código fuente de ai-gateway versión 14 está guardado en GitHub dentro de feature/mindcore-next-phase.
- Bucket user-files privado; límite de 20 MiB por archivo.
- RLS de user_files contiene políticas SELECT/INSERT/UPDATE/DELETE por usuario y prefijo del UUID. Las políticas de Storage aplican el mismo aislamiento a los objetos.

### Biblioteca privada implementada en la rama
- Mis archivos consulta public.user_files filtrando user_id y bucket_id.
- Carga archivos al bucket privado con ruta basada en UUID de usuario.
- Descarga mediante URL firmada de corta duración.
- Previsualiza imágenes, audio, vídeo, PDF y texto/código compatible.
- HTML se presenta como texto, no se ejecuta.
- Eliminación coordinada de objeto Storage y registro de metadata.
- Limpieza del estado al cambiar de usuario.
- El límite de la biblioteca es 20 MiB por objeto, conforme a la configuración actual del bucket.

### Code Studio implementado en la rama
- Nuevo módulo independiente assets/js/code-studio.js.
- Archivos separados index.html, styles.css y app.js.
- Crear, importar, seleccionar, eliminar, guardar y descargar archivos individuales.
- Borrador local separado por propietario.
- Sincronización de archivos de código con user-files bajo el prefijo del propietario.
- Exportación ZIP usando JSZip.
- Vista previa mediante iframe sandbox; allow-scripts solo bajo acción explícita y nunca allow-same-origin.
- CSP bloquea conexiones externas, frames, objetos, formularios y recursos externos.
- No es una terminal ni un sandbox de ejecución en servidor.

### Validación completada
- app.js y code-studio.js pasan sintaxis JavaScript comprobada localmente mediante V8.
- El workflow de GitHub Actions ahora incluye node --check para code-studio.js.
- El gateway v14 está desplegado y el código en GitHub coincide con el source desplegado.
- La estructura de la biblioteca y el bucket privado fueron inspeccionados en Supabase.
- La rama feature/mindcore-next-phase se mantiene como rama de revisión; main no ha sido modificada por esta fase.

### Validación que sigue pendiente
- E2E de carga/descarga/preview/eliminación desde un navegador autenticado real.
- E2E de persistencia Code Studio tras cerrar sesión y volver a entrar.
- Aislamiento de biblioteca entre dos cuentas reales (A/B).
- Pruebas en Android y escritorio.
- Verificación del Preview y deployment actual de Cloudflare de la última revisión.
- Pruebas de memoria/historial desde el navegador autenticado.
- La generación real de modelos 3D, ejecución autónoma de agentes y terminal remota siguen pendientes.
- La descripción corta del repositorio GitHub debe editarse manualmente en About; el conector disponible no ofrece una operación de actualización de ese campo.

No se afirma que la fase esté certificada hasta completar las pruebas de usuario y de dos cuentas.

 
## Actualización de integración 3D — 23 de diciembre de 2026

- Supabase tiene una Edge Function nueva: `three-d-gateway` versión 1, activa con `verify_jwt=true`.
- La función usa una lista permitida de Spaces: Microsoft TRELLIS.2 y Tencent Hunyuan3D 2.1.
- La sesión Supabase se valida en el servidor y `HF_TOKEN` permanece en Edge Function Secrets.
- La acción implementada es exclusivamente `inspect`: consulta `agents.md`, `/gradio_api/info` y `/config`, devuelve endpoints y parámetros filtrados.
- La inspección de esquemas no ejecuta generación ni consume una ejecución ZeroGPU.
- El frontend añade un botón “Verificar API del modelo” y muestra los endpoints y parámetros detectados.
- Stable Fast 3D permanece deshabilitado porque no se verificó su guía API actual.
- La función y los módulos JS pasan el chequeo estático/CI en el commit correspondiente.
- No se han ejecutado todavía llamadas reales desde la interfaz autenticada. La generación, la cola persistente y el visor 3D siguen pendientes.
