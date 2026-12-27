# Seguridad y privacidad de MindCore

## Límites de confianza
- El frontend HTML5 es público; nunca debe contener secretos de proveedores ni la secret/service role key de Supabase.
- Supabase Auth autentica usuarios; PostgreSQL RLS y las políticas de Storage aíslan recursos privados.
- Las Edge Functions validan JWT, propiedad, tamaño, cuota y esquema antes de utilizar claves de servidor.
- Archivos, texto extraído, prompts de terceros y Skills importadas son contenido no confiable.

## Secretos
Los proveedores usan secretos exclusivamente en Supabase Edge Function Secrets: `GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY` y `HF_TOKEN`. Nunca registrar sus valores en GitHub, frontend, localStorage, logs o documentación.

El HTML de referencia OpenRouter que se adjuntó a la conversación incluía una clave API en JavaScript. Debe considerarse comprometida y revocarse/rotarse desde el panel del proveedor. No se reproduce ni se añade al repositorio.

## Datos privados y archivos
- El bucket `user-files` debe seguir privado.
- Las rutas incluyen el UUID del propietario.
- La Edge Function valida la propiedad antes de leer o firmar objetos.
- Las URLs firmadas son temporales.
- La vista previa HTML de Mis archivos muestra texto y no ejecuta el archivo.
- Code Studio usa iframe sandbox sin `allow-same-origin`; los scripts están desactivados por defecto y, al activarlos, CSP bloquea conexiones externas.
- Mis archivos excluye las rutas internas `<uuid>/code-studio/` para no presentar archivos del editor como documentos normales.
- No ejecutar archivos, macros, scripts o binarios importados en el servidor.

## PostgreSQL / RLS
- Las tablas expuestas examinadas tienen RLS habilitado.
- Políticas de `conversations`, `messages`, `memories` y `user_files` limitan operaciones al propietario.
- Las políticas de Storage exigen que la ruta empiece con `auth.uid()`.
- El E2E con dos usuarios aún está pendiente.

### `public.rls_auto_enable()`
Esta función debe seguir siendo `SECURITY DEFINER` porque el event trigger necesita habilitar RLS en tablas recién creadas. El problema era que su permiso EXECUTE estaba concedido a PUBLIC y roles de cliente/servicio.

Se aplicó la migración `20261226001710_restrict_rls_auto_enable_execute`:
- Revoke EXECUTE a `PUBLIC`, `anon`, `authenticated` y `service_role`.
- Función sigue propiedad de `postgres`.
- Event trigger `ensure_rls` continúa habilitado.
- Consulta de verificación confirmó que los tres roles ya no pueden ejecutar directamente la función.
- Una tabla temporal de prueba confirmó que el event trigger todavía activa RLS; luego se eliminó esa tabla.
- Security Advisor dejó de reportar los hallazgos 0028 y 0029 para esta función.

## Autenticación
- Turnstile está integrado en el frontend; falta confirmar el flujo real de Auth en navegador.
- Supabase reporta la protección contra contraseñas filtradas desactivada.
- La organización usa el plan Free. La documentación oficial de Supabase indica que la protección contra contraseñas filtradas requiere Pro o superior; por ello no se marca como activada.
- Requiere configurar Site Key/Secret Key correctamente y probar registro, confirmación, CAPTCHA, login por número/correo, recuperación y logout.

## Riesgos / verificaciones abiertas
1. Completar pruebas A/B de RLS para chats, memoria, archivos y rutas de Storage.
2. E2E de URLs firmadas y expiración.
3. Verificar internamente autenticación y rate limiting de `login-by-number` y `skills-catalog-sync`, que están configuradas con `verify_jwt=false`.
4. Revocar/rotar la clave OpenRouter expuesta en el HTML de referencia.
5. Revisar CORS, dependencias, protección anti-abuso, límites de proveedor y manejo de logs.
6. No habilitar ejecución autónoma ni terminal hasta tener sandbox dedicado y pruebas de aislamiento.

Esta documentación describe controles y riesgos conocidos; no es una auditoría de penetración ni una certificación de seguridad.


## Controles adicionales · 26 de diciembre de 2026
- El código de login-by-number en la rama utiliza una lista de orígenes y un patrón limitado para los hosts temporales de Cloudflare Preview; no concede Access-Control-Allow-Origin: *.
- Cambios de sesión invalidan operaciones asíncronas de biblioteca, memoria e historial para evitar mostrar en pantalla datos de una cuenta anterior.
- La limpieza compensatoria de archivos reduce la posibilidad de objetos huérfanos si falla la inserción de metadata. No es una transacción distribuida: las pruebas de fallos de red y cambio de sesión aún deben completarse.
- auth_leaked_password_protection sigue deshabilitado en el plan Free conectado; no debe presentarse como un control activo.


## Despliegue de CORS en autenticación · 26 de diciembre de 2026

La Edge Function `login-by-number` está desplegada en Supabase versión 10. La versión anterior respondía con `Access-Control-Allow-Origin: *`; la nueva respuesta permite únicamente el origen oficial de MindCore, el Preview estable, previews únicos generados por Cloudflare y los dos orígenes locales de desarrollo documentados en el código. El CAPTCHA sigue validándose mediante Supabase Auth con el `captchaToken` de la solicitud. El endpoint no queda protegido por CORS frente a clientes no-browser; autenticación, CAPTCHA y rate limits siguen siendo controles obligatorios.


## Proyectos privados y aislamiento · 26 de diciembre de 2026

- Se creó `public.projects` con RLS habilitado y cuatro políticas owner-only.
- `conversations.project_id` se valida con una FK compuesta sobre `(project_id,user_id)`; un usuario no puede asociar una conversación propia a un proyecto de otra cuenta.
- Al eliminar el proyecto, la FK ejecuta `ON DELETE SET NULL (project_id)`; conserva el propietario y la conversación.
- La migración es aditiva y no modifica filas existentes salvo añadir `project_id` nullable, por lo que el historial actual permanece sin asignación de proyecto.
- La prueba con dos usuarios reales sigue pendiente.

## Verificación HTTP de CORS · 26 de diciembre de 2026

Se abrió la URL oficial `https://mincoreaistudio.samugithub.workers.dev/` y se ejecutó un `fetch` de prueba desde el navegador contra `login-by-number` con cabeceras que requieren preflight (Content-Type, apikey, Authorization y x-client-info). El navegador resolvió la petición y recibió HTTP 401 `invalid_credentials` para datos deliberadamente inválidos. Esto confirma que el preflight CORS funcionó desde el origen oficial; no es una prueba de inicio de sesión válido. La versión activa v10 ya coincide con el código del repositorio, por lo que no se desplegó otra versión idéntica.


## 3D Studio y token HF compartido · 27 de diciembre de 2026

- `HF_TOKEN` se lee únicamente desde Supabase Edge Function Secrets y se envía al Space en `X-HF-Authorization`; no aparece en JS, HTML, localStorage ni respuestas del chat.
- `three_d_tasks` tiene RLS owner-only y FK compuestas para proyecto y archivos de la misma cuenta. Los usuarios autenticados solo pueden SELECT sus tareas; INSERT/UPDATE/DELETE se revocaron para clientes y quedan reservados al servicio.
- El lock global `three_d_quota_lock` y los RPC de cuota están reservados a service_role; authenticated no tiene EXECUTE sobre esos RPC.
- La cuota del token sería compartida entre usuarios de MindCore; el lock y los RPC están preparados, pero la generación está bloqueada mientras los proveedores actuales no declaren un endpoint funcional. Ningún trabajo GPU se envía en este estado.
- Solo se guardan modelos digitales GLB/GLTF. La entrada visual permanece deshabilitada en esta fase.
- El gateway limita los trabajos a activos creativos, educativos y decorativos no peligrosos.
- Falta la prueba E2E con dos cuentas reales. La ejecución GPU está desactivada hasta que el proveedor exponga una ruta operativa y revisada.
