# Pipeline de archivos de MindCore

## Entrada de archivos
El chat de la rama feature admite una secuencia de selección local, vista previa, validación de tamaño, subida a Storage privado, metadata en `user_files` y referencias de Storage al gateway. El gateway valida usuario/ruta y descarga solo archivos que pertenecen a la sesión autenticada.

Límites del código revisado:
- Hasta 8 adjuntos por turno.
- Máximo 20 MB por archivo.
- Límite conjunto para archivos enviados al gateway de 24 MB.

Los límites deben ajustarse a las cuotas y al proveedor real; no equivalen a soporte para lectura de cualquier formato.

## Lectura de formatos
- Texto/código y algunos archivos Office/PDF/ZIP: el chat puede extraer contenido de formatos permitidos.
- Imagen: solo un modelo compatible con visión.
- Audio/video/PDF binario: depende del adaptador Gemini y de las cuotas del proveedor.
- Tipo binario desconocido: conservar y descargar, pero no afirmar que el modelo lo leyó.

## Asociación y restauración
La rama feature añade asociación de archivo a conversación y mensaje, además de texto extraído limitado. El historial de archivos depende de aplicar la migración SQL y desplegar la Edge Function de esa rama.

## Archivos generados por IA
No existe aún un pipeline general de archivos binarios generados por IA. La siguiente fase debe:
1. Generar el binario en backend.
2. Validar MIME, extensión, tamaño y tipo real.
3. Guardar en el bucket privado.
4. Registrar metadata, propietario, hash y message_id.
5. Entregar URL firmada de corta duración y tarjeta de descarga.
6. Verificar descarga y hash en pruebas.

No representar un bloque de código como archivo descargable real hasta que exista el binario guardado.
