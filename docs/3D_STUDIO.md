# 3D Studio — estado e integración

## Experiencia prevista
MindCore 3D Studio se organiza en tres flujos:
1. Texto a 3D.
2. Imagen a 3D.
3. Múltiples imágenes a 3D, únicamente si el Space seleccionado lo soporta.

La experiencia final debe añadir tareas asíncronas, estados reales, cola, visor WebGL/Three.js, biblioteca privada y descargas. No se marca ninguna de esas capacidades como funcional hasta completar el adapter y probarlo.

## Spaces candidatos investigados

### Microsoft TRELLIS.2
- Space: https://huggingface.co/spaces/microsoft/TRELLIS.2
- Agents guide: https://huggingface.co/spaces/microsoft/TRELLIS.2/agents.md
- Dominio API indicado: `https://microsoft-trellis-2.hf.space`.
- Esquema: `GET /gradio_api/info`.
- Configuración: `GET /config` y localizar el `fn_index` que coincide con el API name.
- Archivo: `POST /gradio_api/upload`, seguido de un objeto FileData.
- Job: `POST /gradio_api/queue/join`, con `data`, `fn_index` y `session_hash`.
- Seguimiento: `GET /gradio_api/queue/data?session_hash=...`.
- Auth: `X-HF-Authorization: Bearer HF_TOKEN`.

### Tencent Hunyuan3D 2.1
- Space: https://huggingface.co/spaces/tencent/Hunyuan3D-2.1
- Agents guide: https://huggingface.co/spaces/tencent/Hunyuan3D-2.1/agents.md
- Dominio API indicado: `https://tencent-hunyuan3d-2-1.hf.space`.
- Esquema: `GET /gradio_api/info`.
- Configuración: `GET /config`; localizar el `fn_index`.
- Carga, job y seguimiento: endpoints de Gradio especificados en el agents guide.

### Stability AI Stable Fast 3D
- Space candidato: https://huggingface.co/spaces/stabilityai/stable-fast-3d
- La URL `agents.md` no fue accesible durante la investigación actual. No se han fijado nombre de endpoint, argumentos, formatos ni parámetros. Mantenerlo deshabilitado hasta inspeccionar `agents.md`, `/gradio_api/info` y `/config`.

## Seguridad y costos
- No colocar HF_TOKEN en el navegador.
- Los Spaces ZeroGPU consumen cuota asociada a la cuenta cuyo token se presenta. No compartir un token del propietario entre usuarios sin cuotas, autenticación y límites por usuario.
- La documentación de Spaces consultada indica cuota diaria por tier; una cuenta Free dispone de 5 minutos GPU diarios. Las colas pueden variar.
- No afirmar que la generación es gratuita ilimitada.
- Validar tamaño, MIME, tipo de imagen y propietario; guardar resultados en Storage privado si licencia y proveedor lo permiten.

## Estado actual
- La vista 3D Studio y los enlaces oficiales están implementados en frontend.
- La generación 3D real, el seguimiento de tareas, el visor y el registro en Supabase todavía no están implementados.
