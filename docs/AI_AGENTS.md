# AI Agents de MindCore

## Estado actual
La vista AI Agents permite describir una meta y solicitar al chat un plan de trabajo. Eso no es todavía un agente autónomo: no ejecuta herramientas ni terminales en segundo plano y no afirma que los archivos hayan sido modificados.

## Modelo de ejecución seguro previsto
1. Usuario crea tarea y establece alcance/permisos.
2. El agente produce un plan estructurado con pasos y criterios de aceptación.
3. El usuario revisa y aprueba los cambios que alteren el proyecto.
4. El agente usa herramientas permitidas de lectura/escritura de archivos dentro del espacio privado del propietario.
5. Los cambios se presentan como diff y se pueden aceptar o revertir.
6. Las verificaciones se ejecutan solo en un sandbox dedicado, efímero y sin secretos de la cuenta.
7. Cada evento y salida se registra con owner_id y RLS.

## Herramientas propuestas
- list_project_files
- read_project_file
- create_project_file
- update_project_file
- delete_project_file (con aprobación)
- inspect_project
- run_tests (solo en un sandbox aislado; no en el Worker principal)

## Límites
- No ejecutar contenido importado desde el navegador o Edge Function.
- No pasar API keys a herramientas que ejecuten código del usuario.
- No permitir acceso por ruta a archivos de otro user_id.
- No habilitar terminal de producción hasta contar con sandbox efímero, permisos de red mínimos, límites de CPU/memoria/tiempo y borrado automático del entorno.
- Los despliegues a Cloudflare y los cambios a main requieren confirmación explícita y revisión.

## Próxima implementación
Crear tareas persistentes y eventos, integrar function calling solo para herramientas allowlisted, presentar diffs y añadir un flujo de aprobación. La ejecución de shell debe esperar la integración de un sandbox dedicado y pruebas de aislamiento.
