# 3D Studio — estado e integración

## Experiencia prevista
MindCore 3D Studio se organiza en tres flujos:
1. Texto a 3D.
2. Imagen a 3D.
3. Varias imágenes a 3D, únicamente cuando el Space elegido lo soporte.

La experiencia final debe incluir tareas asíncronas persistentes, estados reales, cola, visor WebGL/Three.js, biblioteca privada y descarga GLB. No se marca la generación como terminada hasta completar esos pasos y probarlos.

## Spaces investigados

### Microsoft TRELLIS.2
- Space: https://huggingface.co/spaces/microsoft/TRELLIS.2
- Agents guide: https://huggingface.co/spaces/microsoft/TRELLIS.2/agents.md
- Dominio API: https://microsoft-trellis-2.hf.space
- La guía oficial declara un flujo de imagen a GLB.
- Esquema: GET /gradio_api/info.
- Configuración: GET /config; localizar el fn_index asociado al api_name.
- Archivo: POST /gradio_api/upload, seguido de un objeto Gradio FileData.
- Queue: POST /gradio_api/queue/join con data, fn_index y session_hash.
- Seguimiento: GET /gradio_api/queue/data?session_hash=...
- Auth: X-HF-Authorization: Bearer HF_TOKEN.

### Tencent Hunyuan3D 2.1
- Space: https://huggingface.co/spaces/tencent/Hunyuan3D-2.1
- Agents guide: https://huggingface.co/spaces/tencent/Hunyuan3D-2.1/agents.md
- Dominio API: https://tencent-hunyuan3d-2-1.hf.space
- La guía oficial declara generación text-to-3D e image-to-3D.
- Esquema: GET /gradio_api/info.
- Configuración: GET /config; localizar fn_index asociado al api_name.
- Carga, queue y seguimiento: endpoints Gradio indicados por agents.md.
- Auth: X-HF-Authorization: Bearer HF_TOKEN.

### Stability AI Stable Fast 3D
- Space candidato: https://huggingface.co/spaces/stabilityai/stable-fast-3d
- No se obtuvo una guía agents.md verificable en esta inspección.
- No se fijan endpoint, argumentos ni formatos por intuición.
- Permanece deshabilitado en el selector hasta verificar su API real.

## Implementación actual en la rama
- La vista 3D Studio tiene selector de modelo, modo de entrada y botón “Verificar API del modelo”.
- assets/js/three-d-studio.js llama a la Edge Function three-d-gateway mediante una sesión Supabase autenticada.
- three-d-gateway usa HF_TOKEN solo en el servidor, consulta agents.md, /gradio_api/info y /config, y devuelve nombres de endpoints, fn_index y parámetros filtrados.
- Esta operación es solo lectura de metadatos: no inicia trabajos ZeroGPU ni genera modelos.
- Stable Fast 3D no se puede inspeccionar desde este adapter hasta verificar la guía del Space.

## Costos y cuota
- Hugging Face Spaces con ZeroGPU usan cuota asociada al token enviado en X-HF-Authorization.
- La documentación actual de Spaces indica que el token evita usar el pool anónimo compartido y utiliza la cuota de la cuenta asociada.
- La cuota es por cuenta y puede agotarse; no se promete generación ilimitada gratis.
- Nunca colocar HF_TOKEN en el navegador, localStorage, HTML, GitHub ni respuestas del chat.
- El backend debe aplicar límites por usuario, tamaño de entrada, frecuencia y número máximo de tareas.

## Pendiente para activar generación real
1. Revisar los esquemas reales devueltos por three-d-gateway en una sesión autenticada.
2. Mapear cada parámetro de entrada por nombre y tipo, sin asumir que los dos Spaces comparten la misma API.
3. Implementar carga temporal del archivo, join de cola, seguimiento de eventos y cancelación si el Space lo permite.
4. Persistir tareas con propietario y estados, usando RLS.
5. Descargar la salida de Space al bucket privado user-files y crear URL firmada temporal.
6. Validar GLB/GLTF, registrar metadatos y mostrarlo en visor Three.js.
7. Probar con dos usuarios para evitar que una cuenta lea tareas o modelos de otra.

## Estado real — actualizado el 23 de diciembre de 2026
- `three-d-gateway` versión 1 está desplegada y activa en Supabase con `verify_jwt=true`.
- `assets/js/three-d-studio.js` ofrece el botón de verificación de API desde la sesión autenticada.
- La función consulta `agents.md`, `/gradio_api/info` y `/config` de TRELLIS.2 y Hunyuan3D 2.1 y devuelve endpoints, `fn_index` y parámetros filtrados.
- El `HF_TOKEN` se lee únicamente desde los secretos de Supabase y se envía al Space mediante `X-HF-Authorization`; nunca se expone al navegador.
- La inspección es de metadatos, no inicia trabajos GPU.
- La llamada real de inspección aún debe probarse desde una sesión autenticada en la página.
- Stable Fast 3D permanece deshabilitado hasta verificar su guía y esquema.
- Generación de modelos, cola persistente, almacenamiento GLB/GLTF, visor Three.js y biblioteca 3D siguen pendientes.


## Verificación de documentación oficial · 25 de diciembre de 2026

Se consultaron nuevamente las guías oficiales de Spaces:
- TRELLIS.2 `agents.md`: documenta creación de GLB desde una imagen y autenticación con `X-HF-Authorization`, además de `/gradio_api/info`, `/config`, `/gradio_api/queue/join` y `/gradio_api/queue/data`.
- Hunyuan3D 2.1 `agents.md`: documenta flujos de texto e imagen a 3D y el patrón general de cola de Gradio. Sus parámetros deben leerse de su propio esquema.
- Cada Space se debe inspeccionar dinámicamente. No se deben reutilizar parámetros de un Space en otro ni inventar endpoints.

Fuentes oficiales:
- https://huggingface.co/docs/hub/spaces-agents
- https://huggingface.co/docs/hub/spaces-api-endpoints
- https://huggingface.co/docs/inference-providers/pricing
- https://huggingface.co/spaces/microsoft/TRELLIS.2/agents.md
- https://huggingface.co/spaces/tencent/Hunyuan3D-2.1/agents.md

La guía de Spaces indica que ZeroGPU consume la cuota de la cuenta cuyo token se utiliza. La documentación consultada presenta una cuota diaria limitada para cuentas gratuitas, no generación ilimitada. La cuota de Inference Providers es un sistema de facturación distinto.

## Estado actualizado

- TRELLIS.2 y Hunyuan3D 2.1 están registrados en `three-d-gateway` v1 para inspección de esquema.
- La generación real todavía no está implementada: no hay cola persistente, salida GLB/GLTF guardada en Supabase Storage, registro de assets ni visor final.
- `HF_TOKEN` debe estar en Supabase Edge Function Secrets. Nunca se expone al navegador.
- Stable Fast 3D sigue deshabilitado porque no se verificó su guía/esquema desde esta sesión.
