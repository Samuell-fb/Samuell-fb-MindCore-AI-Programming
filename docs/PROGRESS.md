# Progreso de MindCore AI Programming

## Punto de partida auditado
- Rama de producción: main.
- Alojamiento detectado: Cloudflare Worker mincoreaistudio.
- Backend Supabase: proyecto bgbbabwgmkkzpepymihe.
- Claude dejó mejoras importantes en chat móvil, tarjetas de adjuntos, extracción de contenido, selección de modelos, estados de carga y prevención de envíos duplicados.
- La rama ChatGPT está 152 commits detrás de main; no usar como base de integración.

## Fase activa
Fase 3: historial de chat y continuidad.

### Este cambio
- Añade persistencia de conversaciones y mensajes.
- Añade listado y restauración de chats en la barra lateral.
- Vincula adjuntos privados a conversación y mensaje.
- Guarda la respuesta del asistente desde ai-gateway con la clave de servicio del backend.
- Añade URL firmada al restaurar archivos del bucket privado.

### Pendiente antes de producción
- Revisar y fusionar el PR.
- Aplicar la migración SQL indicada.
- Desplegar ai-gateway actualizada.
- Confirmar el secreto de servicio en la función.
- Realizar prueba E2E con dos cuentas para verificar aislamiento RLS.
- Verificar la restauración de imágenes, documentos, audio, vídeo y código en móvil y escritorio.

## No declarado como terminado
La persistencia no se considera probada en producción hasta completar la migración, el despliegue de la función y la prueba E2E.
