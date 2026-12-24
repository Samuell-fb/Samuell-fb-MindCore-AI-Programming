# Mis archivos y Code Studio

## Biblioteca privada

La vista Mis archivos usa el bucket privado user-files.

### Operaciones
- Listar metadata propia en public.user_files con user_id del usuario autenticado y bucket_id = user-files.
- Cargar cualquier tipo de archivo hasta 20 MiB por objeto, que es el límite vigente del bucket.
- Guardar objetos bajo la ruta <auth.uid()>/library/<uuid>-<nombre-seguro>.
- Registrar nombre original, MIME, tamaño y ruta en user_files.
- Crear URL firmada temporal de 5 minutos para descargar.
- Previsualizar imagen, audio, vídeo, PDF y texto/código compatible.
- El contenido HTML se muestra como texto plano en el visor. No se ejecuta desde la biblioteca.
- Eliminar el objeto privado y después su registro de metadata, comprobando user_id y prefijo de ruta.

### Seguridad
- El bucket continúa privado (public = false).
- Las políticas RLS de user_files restringen SELECT/INSERT/UPDATE/DELETE al propietario y validan que el primer segmento de storage_path sea su UUID.
- Las políticas de Storage limitan los objetos al prefijo de auth.uid().
- Los enlaces firmados son temporales; no se almacenan como URL permanentes.
- Al cambiar de cuenta, la lista se limpia y se consulta con el nuevo usuario.

## Code Studio multiparchivo

El módulo assets/js/code-studio.js está separado del controlador general.

### Características
- Archivos iniciales index.html, styles.css y app.js.
- Crear, seleccionar, importar, eliminar y descargar archivos individuales.
- Exportar el proyecto completo como ZIP mediante JSZip.
- Borrador en localStorage separado por UUID de usuario, o por guest para la sesión sin cuenta.
- Sincronización en user-files bajo <auth.uid()>/code-studio/<nombre>.
- Límite de 512 KiB por archivo y 2 MiB para el proyecto en el editor.
- Al recargar se recupera la copia remota del propietario autenticado; los borradores invitados no se mezclan con cuentas.

### Vista previa aislada
- iframe con sandbox vacío por defecto.
- Al habilitar JavaScript, solo se añade allow-scripts. Nunca se añade allow-same-origin.
- CSP bloquea conexiones, frames, objetos, formularios y recursos externos.
- El HTML importado no obtiene acceso al origen principal ni a las credenciales de Supabase.
- La vista previa no es una terminal, no compila TypeScript ni ejecuta comandos de servidor.

## Estado de validación

Validado estáticamente:
- app.js y code-studio.js pasan el parser de JavaScript.
- El módulo Code Studio queda incluido en GitHub Actions.
- El gateway v14 valida la propiedad de user_files y emite enlaces firmados para los artefactos de texto/código generados.

Pendiente de E2E:
- Subir, descargar, previsualizar y eliminar un archivo con una cuenta autenticada real.
- Cerrar sesión, iniciar con una segunda cuenta y comprobar que la biblioteca anterior desaparece.
- Confirmar que el usuario B recibe cero filas de archivos de A y no puede descargar usando una ruta de A.
- Guardar un proyecto desde Code Studio, recargar y restaurar archivos.
- Probar móvil y escritorio, especialmente PDF/vídeo/audio en Android.
- Confirmar que Cloudflare sirve index.html, code-studio.js, app.js y CSS de la misma revisión.
