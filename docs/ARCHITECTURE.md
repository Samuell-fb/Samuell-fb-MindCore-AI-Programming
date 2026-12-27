# Arquitectura de MindCore AI Programming

## Diagrama lógico

```text
Navegador (HTML5 / CSS3 / JavaScript)
  ├─ Supabase Auth (sesión y JWT)
  ├─ PostgreSQL con RLS
  │    ├─ profiles
  │    ├─ conversations / messages
  │    ├─ projects
  │    ├─ memories / user_files
  │    ├─ skills / plugins
  │    ├─ three_d_tasks
  │    └─ three_d_quota_lock (RPC solo service_role)
  ├─ Storage privado user-files
  └─ Supabase Edge Functions
       ├─ login-by-number
       ├─ ai-gateway
       └─ three-d-gateway
            ├─ inspección dinámica de Spaces
            ├─ texto a 3D Hunyuan3D
            ├─ cola Gradio y estados persistentes
            └─ persistencia privada GLB/GLTF

Cloudflare Worker mincoreaistudio sirve los assets públicos.
GitHub Actions valida sintaxis JS, tests estáticos y tipos de Edge Functions.
```

## Frontend

- `index.html`: landing, dashboard y vistas.
- `assets/css/styles.css`: diseño responsive.
- `assets/js/config.js`: configuración pública de Supabase y Turnstile.
- `assets/js/app.js`: navegación, auth, memoria, archivos, proyectos, Skills y complementos.
- `assets/js/chat-experience.js`: chat, adjuntos, persistencia y restauración de conversación/proyecto.
- `assets/js/models.js`: catálogo de modelos.
- `assets/js/code-studio.js`: editor multiparchivo, guardado, preview aislado y exportación ZIP.
- `assets/js/three-d-studio.js`: inspección, generación, tareas, historial y visor GLB/GLTF.

No se incluyen secretos de proveedores ni claves service-role en el navegador.

## Supabase

### Tablas
- `profiles`: perfil y número de cuenta.
- `conversations` y `messages`: historial por propietario.
- `projects`: espacios privados para agrupar conversaciones.
- `memories`: recuerdos del usuario.
- `user_files`: metadata y rutas de Storage.
- `skills` y `plugins`: catálogos.
- `three_d_tasks`: historial de tareas 3D por propietario.
- `three_d_quota_lock`: lock global privado para el HF_TOKEN compartido.

La asociación conversación/proyecto y tareas/proyecto/archivo usa claves foráneas compuestas para mantener el mismo propietario. RLS limita lectura y escritura a la cuenta correspondiente.

### Edge Functions
- `login-by-number` v10 activa: autenticación por número/correo; CORS allowlist.
- `ai-gateway` v16 activa: gateway multimodelo.
- `three-d-gateway` v2 preparada en la rama: texto a 3D, cola y persistencia privada. Despliegue pendiente de CI.
- `skills-catalog-sync` v8 activa.

### Storage y cuota
El bucket `user-files` es privado y limita cada objeto a 20 MiB. Los resultados 3D se guardan bajo el prefijo del dueño. El token HF permanece en Supabase Secrets. Como su cuota es compartida, se permite una tarea activa y tres envíos por 24 horas para la instalación.

## Cloudflare y GitHub

- Worker oficial: `mincoreaistudio`.
- URL oficial: https://mincoreaistudio.samugithub.workers.dev/
- `main` es producción; `feature/mindcore-actualizaciones-futuras` es la rama permanente.
- La rama no se considera producción hasta integrarse y verificar el mismo Worker oficial.
