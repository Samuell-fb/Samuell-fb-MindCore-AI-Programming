[object Object]

## Proyectos multiusuario y CORS · 26 de diciembre de 2026

- PostgreSQL 17 CREATE TABLE / foreign-key constraints: https://www.postgresql.org/docs/17/sql-createtable.html y https://www.postgresql.org/docs/17/ddl-constraints.html
  - La acción `ON DELETE SET NULL (project_id)` permite conservar `user_id` al eliminar el proyecto asociado.
- Supabase CORS para Edge Functions: https://supabase.com/docs/guides/functions/cors
  - Se comprobó preflight desde el origen oficial; la Edge Function respondió con JSON 401 deliberado y el navegador no bloqueó la petición por CORS.
- Spaces as Agent Tools, TRELLIS.2: https://huggingface.co/spaces/microsoft/TRELLIS.2/agents.md
- Spaces as Agent Tools, Hunyuan3D 2.1: https://huggingface.co/spaces/tencent/Hunyuan3D-2.1/agents.md
  - Ambos documentan auth `X-HF-Authorization`, lectura de `/gradio_api/info`, `/config`, cola `/gradio_api/queue/join`, streaming `/gradio_api/queue/data` y subida de ficheros a `/gradio_api/upload`.
- Gradio queue outputs: https://gradio.app/main/guides/querying-gradio-apps-with-curl
- Gradio File outputs: https://gradio.app/main/docs/gradio/file
