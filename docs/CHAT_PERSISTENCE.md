# Persistencia del historial de chat

## Objetivo
Esta mejora agrega persistencia de conversaciones y mensajes a MindCore, aprovechando las tablas public.conversations, public.messages y public.user_files existentes. El chat ya no depende únicamente del estado en memoria de la pestaña.

## Cambios
- La interfaz crea una fila en conversations en el primer envío.
- Los mensajes del usuario se insertan desde el cliente autenticado; la política RLS existente permite únicamente mensajes con role = user.
- ai-gateway valida que conversationId pertenezca al usuario autenticado y guarda la respuesta del asistente en messages usando la clave de servicio del backend.
- user_files añade conversation_id, message_id y extracted_text para asociar adjuntos al mensaje que los originó y recuperar texto extraído privado.
- La barra lateral lista las conversaciones guardadas y permite abrirlas en otra sesión.
- Los adjuntos se recuperan mediante URL firmada de corta duración. No se vuelve público el bucket user-files.

## Requisitos de despliegue
1. Aplicar la migración 20261222212500_chat_history_persistence.sql en Supabase.
2. Volver a desplegar la Edge Function ai-gateway desde esta versión del repositorio.
3. Confirmar que el entorno de ai-gateway dispone de SUPABASE_SECRET_KEYS o SUPABASE_SERVICE_ROLE_KEY. La clave nunca debe estar en el frontend.
4. Publicar el cambio frontend desde main solo después de revisar y fusionar el PR.

## Límites conocidos
- Esta versión restaura mensajes y adjuntos asociados y permite agrupar conversaciones en proyectos privados. La búsqueda avanzada, carpetas dentro de proyectos, exportación de conversaciones y borrado con limpieza de objetos Storage siguen pendientes.
- Las URLs firmadas se generan al abrir la conversación y duran una hora.
- Si falta la clave de servicio, MindCore muestra la respuesta generada, pero informa que no pudo persistirse el mensaje del asistente.
- Los archivos generados por la IA todavía requieren una fase independiente de creación de binarios y registro de artefactos.


## Proyectos privados · Fase 3

La migración `20261227012000_projects_workspace.sql` fue aplicada en Supabase y añadida al repositorio.

- `public.projects` almacena proyectos con propietario, nombre, descripción, color y estado archivado.
- RLS limita SELECT, INSERT, UPDATE y DELETE a `auth.uid() = user_id`.
- `public.conversations.project_id` asocia conversaciones opcionalmente a un proyecto.
- La clave foránea compuesta `(project_id, user_id) -> projects(id, user_id)` impide asociar un chat al proyecto de otra cuenta.
- Si se elimina un proyecto, solo se establece `project_id` en NULL; la conversación y sus mensajes se conservan.
- La interfaz permite crear, buscar, renombrar, archivar/reactivar y seleccionar un proyecto para nuevas conversaciones.
- Al reabrir una conversación, se restaura el proyecto asociado. Los chats anteriores permanecen con `project_id = NULL`.

La prueba E2E con dos cuentas reales aún debe ejecutarse antes de integrar el frontend en `main`.


## Robustez del contexto y validación de mensajes · 27 de diciembre de 2026

El gateway no debe rechazar un mensaje nuevo solo porque exista una fila antigua vacía, mal formada o que exceda los límites. Antes de la llamada al proveedor, `message-utils.ts`:

- admite solo roles `user` y `assistant`;
- normaliza textos y partes de texto;
- elimina filas vacías o antiguas inválidas;
- conserva primero los mensajes más recientes;
- limita a 20 mensajes, 12,000 caracteres por mensaje y 40,000 caracteres en total;
- une mensajes consecutivos del mismo rol, respetando el límite por mensaje;
- exige que el último turno sea del usuario.

Una petición nueva que supera 12,000 caracteres recibe un mensaje específico para dividirla. El historial antiguo inválido ya no causa el mismo error genérico.

## Modo Auto, selección manual y razonamiento

- Auto puede continuar con otro proveedor configurado cuando un modelo falla por autenticación/configuración, disponibilidad, parámetros, cuota, límite de solicitudes o errores temporales de red/servidor.
- El error HTTP 402 no se reintenta ni se evita: la autorización de consumo debe seguir siendo explícita.
- La selección manual se mantiene fija y no cambia de proveedor sin que el usuario cambie el modelo.
- El nivel solicitado (Rápido, Equilibrado, Profundo o Máximo) se transmite al gateway. La respuesta indica el nivel aplicado o el valor predeterminado si el proveedor no admite el parámetro.
- Las pruebas Deno cubren el normalizador y la política de reintentos; la prueba de inferencia autenticada desde el navegador queda como verificación E2E.
