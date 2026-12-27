# Plan de pruebas MindCore

## Validaciones automáticas

El workflow `.github/workflows/quality.yml` valida:
- Sintaxis de JavaScript con Node.js 22.
- Pruebas estáticas de regresión en `tests/mindcore-static-guards.test.mjs`.
- Tests Deno de helpers de artefactos.
- Tipos de las cuatro Supabase Edge Functions.

Las pruebas CI de cada commit de esta rama deben revisarse; las pruebas estáticas no sustituyen las pruebas de navegador ni E2E.

## Auth y CAPTCHA

- Registrar una cuenta nueva y confirmar correo.
- Iniciar sesión por correo y por número de cuenta.
- Probar contraseña incorrecta, recuperación y logout.
- Completar Turnstile en el hostname oficial.
- Verificar que mensajes de error no permitan enumerar usuarios.
- CORS: prueba desde navegador en la URL oficial completada. El fetch con cabeceras de preflight llegó a `login-by-number` y devolvió 401 por credenciales inválidas, sin error CORS. Completar además un login válido.

## Historial y memoria

- Crear conversación, enviar mensajes, recargar y restaurar.
- Abrir conversación antigua y continuar.
- Crear, editar, pausar/reactivar y borrar recuerdos.
- Comprobar que solo recuerdos activos del propietario entren al contexto.
- Cerrar sesión y reingresar; confirmar que no se conserva contenido de la cuenta anterior.

## Mis archivos

Con cuenta A:
- Subir PNG, PDF, MP4, MP3, TXT, HTML, ZIP y un archivo binario.
- Comprobar propietario, bucket, ruta y metadata.
- Previsualizar solo los formatos admitidos; HTML debe mostrarse como texto.
- Descargar mediante URL firmada y comprobar su expiración.
- Eliminar y comprobar que desaparecen metadata y objeto.
- Confirmar que archivos internos de Code Studio no aparecen como elementos de la biblioteca.

## Code Studio

- Crear/importar archivos HTML, CSS y JS.
- Guardar, recargar y comprobar restauración desde Supabase.
- Borrar archivo remoto y confirmar que no reaparece desde caché local antiguo.
- Verificar iframe sandbox/CSP y exportación ZIP.
- Revisar el uso desde Android y escritorio.

## Proyectos y asociación de conversaciones

- Crear un proyecto desde Proyectos y comprobar nombre/descripción/color.
- Abrir un Chat desde un proyecto y enviar un mensaje; comprobar que la fila de conversations incluye el project_id correcto.
- Recargar la página, abrir la conversación desde el historial y confirmar que el proyecto se restaura.
- Cambiar el proyecto seleccionado y comprobar que solo afecta a nuevas conversaciones.
- Renombrar, archivar y reactivar un proyecto; comprobar que las conversaciones históricas se conservan.
- Eliminar un proyecto mediante Supabase y verificar que la conversación permanece con project_id NULL.
- Intentar asignar un project_id de otro usuario y confirmar que la FK compuesta lo rechaza.

## Aislamiento A/B (obligatorio antes de fusionar)

Con dos cuentas reales e independientes:
- A crea chat, recuerdo, adjunto y archivo privado.
- B inicia sesión y no debe ver los recursos de A.
- Probar acceso a UUID de fila y ruta de Storage de A: B debe recibir denegación.
- B no debe poder crear URLs firmadas de rutas de A.
- Cambiar de cuenta sin recargar y comprobar limpieza de UI/Blob URLs.
- Repetir logout/login y recarga.
- Repetir en Code Studio y proyectos.

Esta matriz todavía no se ha ejecutado.

## Modelos de IA

- Probar cada proveedor con una solicitud mínima autenticada.
- Probar respuestas 401, 402, 403, 429, 5xx, timeout y fallback.
- Mostrar proveedor/modelo realmente utilizado.
- Probar `openrouter/free` con `OPENROUTER_API_KEY`.
- Probar DeepSeek/Kimi/GLM con `HF_TOKEN`; revisar crédito y autorización antes de habilitar inferencia con coste.
- No declarar un modelo funcional solo por estar en el catálogo.

## AI Agents y 3D Studio

- AI Agents: probar plan, tarea persistente, eventos, aprobación, cancelación y artefactos cuando el orquestador esté implementado.
- 3D: verificar que la inspección de Hunyuan informa que texto a 3D está deshabilitado y que `action=generate` devuelve 422 antes de reclamar cuota. Verificar también que TRELLIS.2 queda en inspección, sin subir imágenes.
- AI Agents sigue siendo planificador; no afirmar que ejecuta herramientas.
- 3D: no hacer una prueba GPU mientras los Spaces actuales no inicialicen una ruta compatible; primero debe revisarse otro Space oficial o de confianza.
- 3D: verificar que el propietario A no puede leer el task ID ni el file ID del usuario B; probar RLS de `three_d_tasks`, `user_files` y ruta Storage.
- 3D: comprobar que el gateway rechaza la generación no habilitada antes de reclamar cuota y que no crea ninguna tarea. Cuando se habilite un proveedor compatible, volver a activar las pruebas de cola y cuota.
- 3D: confirmar que las entradas no admitidas reciben un rechazo y que el envío de imágenes permanece deshabilitado.
- La primera prueba GPU real está bloqueada por el proveedor actual. CI valida sintaxis/contratos, no la cuota del Space ni la respuesta del modelo.

## URL de prueba

Las pruebas públicas del producto se realizan en la única URL oficial:

**https://mincoreaistudio.samugithub.workers.dev/**

No crear ni comunicar otra URL para mostrar cambios. La prueba visual de producción se realiza después de que los cambios estén integrados y desplegados en el Worker oficial.


## Regresión del Chat · historial y modo de proveedor

- Enviar el mensaje mínimo `hola` con una conversación nueva.
- Enviar `hola` después de una conversación que contenga filas antiguas vacías o mal formadas; la fila antigua no debe bloquear el prompt actual.
- Incluir mensajes anteriores de más de 12,000 caracteres y comprobar que se descartan del contexto; el mensaje actual debe mantenerse.
- Verificar límites de 20 mensajes y 40,000 caracteres totales.
- Verificar que turnos consecutivos del mismo rol se combinan sin cambiar el orden.
- En Auto, simular 401, 403, 404, 429, 5xx y errores de red; debe intentar otro proveedor configurado.
- En Auto, confirmar que un 402 de inferencia de pago no se reintenta ni consume saldo.
- En modo manual, simular un fallo del modelo elegido y confirmar que no cambia a otro proveedor.
- Probar Rápido, Equilibrado, Profundo y Máximo: comprobar en la respuesta el nivel solicitado y el aplicado; los proveedores sin soporte muestran su modo predeterminado.
- Repetir la prueba desde navegador móvil y escritorio con una sesión válida.
