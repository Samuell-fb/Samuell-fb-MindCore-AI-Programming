# 3D Studio

## Estado real de esta fase

3D Studio conserva la inspección dinámica de Hugging Face Spaces, el esquema de tareas privadas y la interfaz preparada para visor GLB/GLTF. **La generación está bloqueada intencionalmente** porque el código oficial publicado de Tencent Hunyuan3D 2.1 no inicializa el componente de texto a 3D. La guía `agents.md` puede describir capacidades que el despliegue actual del Space no tiene habilitadas.

No se envían trabajos GPU mientras no exista una ruta funcional confirmada en el código activo del Space. Tampoco se consume cuota por pulsar o intentar abrir la vista.

## Spaces revisados

### Tencent Hunyuan3D 2.1
- Space: https://huggingface.co/spaces/tencent/Hunyuan3D-2.1
- Agents guide: https://huggingface.co/spaces/tencent/Hunyuan3D-2.1/agents.md
- Dominio API: `tencent-hunyuan3d-2-1.hf.space`
- La guía del Space describe modos de texto e imagen.
- **El código actual de `gradio_app.py` incluye una excepción que informa que texto a 3D está deshabilitado** y la inicialización de su componente de texto a imagen está comentada. MindCore refleja el bloqueo en `generationAvailable:false` y devuelve 422 para cualquier acción `generate`.
- El gateway no envía la solicitud ni reclama el cupo compartido.

### Microsoft TRELLIS.2
- Space: https://huggingface.co/spaces/microsoft/TRELLIS.2
- Agents guide: https://huggingface.co/spaces/microsoft/TRELLIS.2/agents.md
- Dominio API: `microsoft-trellis-2.hf.space`
- El Space declara generación de GLB desde una imagen.
- MindCore consulta el esquema, pero la entrada de imagen permanece desactivada en esta fase. No se envían imágenes a Spaces desde esta interfaz.

### Stability AI Stable Fast 3D
- Space candidato: https://huggingface.co/spaces/stabilityai/stable-fast-3d
- No se verificó una ruta autenticada y compatible durante esta fase.
- No aparece como opción operativa.

## Arquitectura preparada

1. El navegador autenticado llama a `three-d-gateway` con `action=inspect`.
2. El gateway verifica JWT y obtiene el `HF_TOKEN` solo desde Supabase Edge Function Secrets.
3. Consulta `agents.md`, `/gradio_api/info` y `/config`; devuelve esquemas y el motivo por el que la generación no está disponible.
4. La sección 3D muestra el esquema en modo de solo lectura. El botón de generación está deshabilitado y el backend devuelve 422 si se intenta llamar directamente.
5. Cuando un Space publique código que habilite un endpoint compatible, el flujo de tareas previsto usa `three_d_tasks`, el lock global y la cola Gradio.
6. El visor está preparado para una URL firmada de corta duración. Los archivos que finalmente se acepten se guardarían en el bucket privado `user-files` bajo el UUID del propietario.

## Cuota y seguridad

- El `HF_TOKEN` pertenece al propietario de la cuenta y nunca se entrega al navegador.
- La cuota ZeroGPU es compartida por todos los usuarios de MindCore y no es ilimitada.
- `three_d_tasks` tiene RLS de lectura por propietario. Los clientes autenticados pueden leer sus tareas, pero no insertar, actualizar ni borrarlas directamente; solo la Edge Function con service_role puede modificarlas.
- `three_d_quota_lock` y sus RPC están reservados a service_role.
- Se diseñó un límite global de una tarea activa y tres envíos por 24 horas. La función no inicia trabajos mientras el proveedor indique que no hay generación disponible.
- Solo se admitirían activos decorativos y no peligrosos; el resultado guardado se limita a GLB/GLTF.

## Migraciones aplicadas

- `20261227012000_projects_workspace.sql`: proyectos privados y asociación de conversaciones por propietario.
- `20261227013000_three_d_tasks.sql`: tareas privadas y referencias al mismo propietario.
- `20261227014000_three_d_shared_quota.sql`: lock global del token y RPC protegidas.
- `20261227015000_three_d_tasks_server_only_writes.sql`: lectura de tareas para el dueño; escrituras exclusivas del servidor.

## Qué falta para activar generación

1. Un Space oficial/fiable con código realmente habilitado para un endpoint de texto a 3D, o una alternativa que supere revisión de seguridad y confianza.
2. Consultar el esquema publicado actual, confirmar que sus entradas producen un modelo 3D y no una imagen, y realizar una prueba autenticada con cuota controlada.
3. Verificar almacenamiento del archivo final y su visor con una cuenta real.

No se considera generación real la mera presencia de un botón, de un endpoint en `agents.md` o de un nombre en el catálogo.

## Fuentes
- https://huggingface.co/spaces/tencent/Hunyuan3D-2.1/agents.md
- https://huggingface.co/spaces/tencent/Hunyuan3D-2.1
- https://huggingface.co/spaces/microsoft/TRELLIS.2/agents.md
- https://huggingface.co/docs/hub/spaces-agents
- https://gradio.app/main/guides/querying-gradio-apps-with-curl
