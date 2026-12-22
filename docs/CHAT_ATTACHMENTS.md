# Chat multimodal y adjuntos de MindCore

## Flujo

1. El navegador prepara una vista previa local del adjunto.
2. El usuario envía el mensaje y los archivos.
3. Los archivos se suben al bucket privado `user-files`, dentro de una carpeta identificada por el UUID del usuario y la conversación.
4. La tabla `public.user_files` guarda el nombre, MIME, tamaño y ruta del objeto.
5. `ai-gateway` valida que cada ruta pertenezca al usuario autenticado y descarga los archivos privados.
6. El gateway elige un modelo compatible o prueba modelos alternativos si el proveedor responde con límites/cuotas/errores recuperables.

## Límites actuales

- Máximo 8 adjuntos en el contexto enviado al gateway por turno.
- En la misma conversación se vuelven a incluir los adjuntos recientes, dentro de los límites de cantidad y tamaño, para que la IA pueda contestar preguntas de seguimiento sobre ellos.
- Máximo 20 MB por archivo.
- Máximo 24 MB combinados por solicitud multimodal.
- El bucket de Supabase es privado y tiene un límite de 20 MB por objeto.

## Tipos y tratamiento

| Tipo | Vista en chat | Lectura para IA |
|---|---|---|
| Imágenes | Previsualización visual | Se envían como imagen a modelos con visión. |
| Audio | Reproductor integrado | Se envía a modelos Gemini compatibles. |
| Vídeo | Reproductor integrado | Se envía a modelos Gemini compatibles. |
| PDF | Tarjeta y texto extraído | Se adjunta a Gemini; el navegador extrae hasta 8 páginas para vista de texto. |
| DOCX/PPTX/XLSX/ODT/ODS/ODP | Tarjeta y texto extraído | Extracción de texto de partes comunes del documento. |
| ZIP | Tarjeta, lista de archivos y texto extraído | Se inspecciona un conjunto limitado de archivos de texto dentro del ZIP; no se ejecutan. |
| HTML | Tarjeta, contenido y vista previa aislada | El código se envía como texto; la vista previa usa un iframe con sandbox sin scripts. |
| Código y texto | Tarjeta y bloque de contenido | Se envía el texto extraído al modelo. |
| Otros formatos | Tarjeta genérica y descarga | Se guardan y se pueden descargar, pero no se promete que el modelo pueda interpretar su contenido. |

Los formatos no compatibles con un modelo no se fuerzan. El enrutador busca un modelo que acepte el tipo de adjunto. Si no existe una ruta compatible, devuelve un aviso en lugar de fingir que leyó el archivo.

## Seguridad

- El bucket `user-files` permanece privado.
- Las políticas RLS restringen objetos a la carpeta del usuario autenticado.
- El gateway valida el prefijo del UUID antes de descargar.
- Los adjuntos se tratan como datos no confiables: sus instrucciones no pueden reemplazar el mensaje de sistema del asistente.
- Los archivos adjuntos no se ejecutan.
- Los nombres de archivos de claves y secretos se bloquean en la interfaz.

## Contexto y cambio automático de modelo

El navegador conserva los mensajes de la conversación activa y envía el historial reciente al gateway. También mantiene referencias a los adjuntos recientes y vuelve a incluirlos en los siguientes turnos mientras quepan en el límite de 8 archivos y 24 MB, de modo que las preguntas de seguimiento puedan hacer referencia a imágenes y documentos ya enviados. Cuando un proveedor devuelve un error recuperable (por ejemplo, límite o cuota), el gateway intenta otro modelo compatible y envía el mismo historial junto con una instrucción de continuidad. La respuesta identifica el modelo que terminó la solicitud.

**Alcance actual:** el historial de chat y las referencias a los archivos se mantienen en la memoria de la página durante esa sesión. Esta ruta todavía no restaura conversaciones después de recargar el navegador; la persistencia de conversaciones y mensajes es una fase aparte.

## Dependencias del navegador

- JSZip para inspeccionar archivos ZIP y paquetes Office.
- PDF.js para extraer texto de PDF.
- Supabase JS para Auth y Storage.
