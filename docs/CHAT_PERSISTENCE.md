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
- Esta versión restaura mensajes y adjuntos asociados; no implementa todavía carpetas, búsqueda, archivado, exportación ni borrado con limpieza de objetos Storage.
- Las URLs firmadas se generan al abrir la conversación y duran una hora.
- Si falta la clave de servicio, MindCore muestra la respuesta generada, pero informa que no pudo persistirse el mensaje del asistente.
- Los archivos generados por la IA todavía requieren una fase independiente de creación de binarios y registro de artefactos.
