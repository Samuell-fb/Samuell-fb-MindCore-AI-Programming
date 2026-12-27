# 3D Studio

## Alcance de esta fase

3D Studio usa Spaces de Hugging Face mediante APIs Gradio. El token permanece en Supabase Edge Function Secrets y no se envía al navegador.

El flujo conectado es texto a 3D con Hunyuan3D 2.1, sujeto al endpoint de generación que publique el esquema actual del Space. El flujo de imagen a 3D no se habilita desde esta interfaz en esta fase; TRELLIS.2 puede inspeccionarse, pero no iniciar trabajos visuales desde MindCore.

## Arquitectura

1. La interfaz autenticada llama a `three-d-gateway` con `action=inspect`.
2. El gateway consulta `agents.md`, `/gradio_api/info` y `/config` del Space seleccionado.
3. La interfaz muestra solo endpoints de texto compatibles; no se fija un `fn_index` ni se asume un orden de parámetros.
4. Al pulsar Generar, el gateway verifica propietario, proyecto, esquema, descripción y cuota.
5. El gateway reclama el cupo global del token, envía la solicitud a `/gradio_api/queue/join` con el `HF_TOKEN` del servidor y crea una tarea persistente.
6. La interfaz consulta `action=status`; el gateway lee eventos en `/gradio_api/queue/data`.
7. Al recibir el resultado, el gateway acepta únicamente GLB/GLTF, lo descarga desde el Space, lo guarda en el bucket privado `user-files` y crea metadata en `public.user_files`.
8. La interfaz recupera una URL firmada temporal y muestra el modelo con `model-viewer`. El archivo permanece en Mis archivos después de que caduque la URL.

## Spaces verificados

### Tencent Hunyuan3D 2.1
- Space: https://huggingface.co/spaces/tencent/Hunyuan3D-2.1
- Agents guide: https://huggingface.co/spaces/tencent/Hunyuan3D-2.1/agents.md
- Dominio API: `tencent-hunyuan3d-2-1.hf.space`
- La guía actual describe flujos de texto e imagen a 3D.
- MindCore habilita solo endpoints de texto cuya entrada se identifica dinámicamente en el esquema.

### Microsoft TRELLIS.2
- Space: https://huggingface.co/spaces/microsoft/TRELLIS.2
- Agents guide: https://huggingface.co/spaces/microsoft/TRELLIS.2/agents.md
- Dominio API: `microsoft-trellis-2.hf.space`
- La guía actual describe generación de GLB desde una imagen.
- MindCore consulta el esquema, pero el envío de imágenes permanece desactivado en esta fase.

### Stability AI Stable Fast 3D
- Space candidato: https://huggingface.co/spaces/stabilityai/stable-fast-3d
- No se ha verificado una guía/esquema actual desde esta fase.
- Permanece fuera del selector operativo.

## Cuotas y protección

- El `HF_TOKEN` es un secreto del propietario y nunca se entrega al cliente.
- Las llamadas ZeroGPU consumen la cuota de la cuenta asociada al token; no son ilimitadas. Fuentes: [Hugging Face Spaces as Agent Tools](https://huggingface.co/docs/hub/spaces-agents) y las guías `agents.md` de cada Space.
- La cuota se comparte por todos los usuarios de la instancia de MindCore.
- La tabla global `three_d_quota_lock` permite una generación activa para el token compartido.
- El control global limita el servicio a 3 envíos en 24 horas. También hay un límite por cuenta de 1 tarea activa y 3 envíos en 24 horas.
- El sistema no inicia una generación al abrir la vista; cada tarea requiere pulsar el botón.
- Las descripciones se limitan a activos creativos, educativos y decorativos no peligrosos.
- Los resultados guardados en Mis archivos se limitan a GLB/GLTF.

## Migraciones

- `20261227012000_projects_workspace.sql`: proyectos privados y asociación de chats con relación compuesta de propietario.
- `20261227013000_three_d_tasks.sql`: tareas persistentes, RLS owner-only, claves foráneas compuestas para proyecto/resultado e índices.
- `20261227014000_three_d_shared_quota.sql`: lock global del token y RPCs protegidas para reclamar, renovar y liberar cuota.

## Estado de pruebas

Implementado en la rama de Fase 3; `three-d-gateway` v2 está desplegada y ACTIVE en Supabase:
- Inspección dinámica de los dos Spaces.
- Envío de texto a Hunyuan3D mediante endpoint/índice descubiertos en tiempo real.
- Tareas persistentes, seguimiento de estado, límite global y por cuenta.
- Persistencia privada de resultados GLB/GLTF y metadata.
- Historial, descarga temporal y visor GLB/GLTF.

Aún requiere una prueba real autenticada desde la interfaz para confirmar el endpoint concreto que expone la versión actual del Space y descargar el primer resultado. CI y el despliegue de la Edge Function no sustituyen esa prueba GPU.

## Fuentes oficiales
- https://huggingface.co/docs/hub/spaces-agents
- https://huggingface.co/docs/hub/spaces-api-endpoints
- https://huggingface.co/spaces/tencent/Hunyuan3D-2.1/agents.md
- https://huggingface.co/spaces/microsoft/TRELLIS.2/agents.md
- https://gradio.app/main/guides/querying-gradio-apps-with-curl
