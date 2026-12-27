# Arquitectura de MindCore AI Programming

## Diagrama lógico

```text
Navegador (HTML5 / CSS3 / JavaScript)
  ├─ Supabase Auth (sesión y JWT)
  ├─ Supabase PostgreSQL (RLS)
  │    ├─ profiles
  │    ├─ conversations / messages
  │    ├─ memories
  │    ├─ user_files
  │    ├─ skills / plugins
  │    └─ futuros agent_tasks / three_d_tasks / assets
  ├─ Supabase Storage (bucket privado user-files)
  └─ Supabase Edge Functions
       ├─ login-by-number
       ├─ skills-catalog-sync
       ├─ ai-gateway
       │    ├─ Gemini
       │    ├─ Groq
       │    ├─ OpenRouter
       │    └─ Hugging Face / DeepInfra (requiere HF_TOKEN y prueba)
       └─ three-d-gateway
            └─ inspección de Spaces TRELLIS.2 / Hunyuan3D 2.1

Cloudflare Worker mincoreaistudio sirve los assets públicos del frontend.
GitHub Actions valida sintaxis JS, tests estáticos y tipos de Edge Functions.
```

## Frontend

- `index.html`: estructura y vistas.
- `assets/css/styles.css`: diseño responsive.
- `assets/js/config.js`: URL y clave publicable de Supabase, Site Key de Turnstile y configuración pública.
- `assets/js/app.js`: navegación, autenticación, memoria, Mis archivos, Skills y complementos.
- `assets/js/chat-experience.js`: chat, adjuntos, persistencia/restauración de conversación y selección de modelos.
- `assets/js/models.js`: catálogo de modelos.
- `assets/js/code-studio.js`: editor multiparchivo, guardado, importación, preview sandbox y exportación ZIP.
- `assets/js/three-d-studio.js`: inspección de esquemas de Spaces 3D.

No se incluyen secretos de proveedores ni claves secret/service-role de Supabase en el navegador.

## Supabase

### PostgreSQL
- `profiles`: perfil y número de cuenta.
- `conversations`: conversaciones por propietario.
- `messages`: mensajes y relación de conversación/propietario.
- `memories`: recuerdos manuales y editables.
- `user_files`: metadata, owner y rutas Storage.
- `skills`: catálogo y Skills personales.
- `plugins`: catálogo de complementos.

Las tablas examinadas tienen RLS habilitado. Las políticas de chats, mensajes, recuerdos y archivos filtran por `auth.uid()`. La seguridad multiusuario aún requiere E2E A/B.

### Storage
El bucket `user-files` es privado. Los objetos se guardan bajo un prefijo UUID del propietario. Mis archivos usa rutas `<uuid>/library/`; Code Studio usa `<uuid>/code-studio/`; los adjuntos de chat usan rutas asociadas a conversación. El límite configurado es 20 MiB por objeto.

### Edge Functions activas observadas
- `ai-gateway` v14, JWT requerido.
- `three-d-gateway` v1, JWT requerido.
- `skills-catalog-sync` v8, JWT no exigido por configuración de plataforma; revisar autenticación interna.
- `login-by-number` v9, JWT no exigido por configuración de plataforma; es un flujo de inicio de sesión y debe validar CAPTCHA/credenciales internamente.

### Seguridad de event trigger
`public.rls_auto_enable()` sigue siendo `SECURITY DEFINER` propiedad de postgres porque habilita RLS al crear tablas. La migración `20261226001710_restrict_rls_auto_enable_execute` revocó EXECUTE para PUBLIC y roles de cliente/servicio. El event trigger `ensure_rls` se mantuvo activo y una tabla temporal de prueba confirmó que sigue habilitando RLS.

## Cloudflare y GitHub

- Worker: `mincoreaistudio`.
- URL: https://mincoreaistudio.samugithub.workers.dev/
- Producción sigue apuntando a `main`.
- El PR #2 construye Preview desde `feature/mindcore-next-phase`; ese Preview no equivale a producción.
- GitHub Actions valida sintaxis JavaScript, tests estáticos de regresión y tipos de Edge Functions.

## Capacidades que siguen siendo futuras

- AI Agent Orchestrator y colas persistentes.
- Sandbox de servidor para ejecución de código arbitrario.
- Prueba GPU real con Hunyuan3D desde sesión autenticada.
- Flujo de imagen a 3D y adaptadores de Spaces adicionales.
- Connectors OAuth de complementos.
- Analíticas, cuotas y panel owner/admin.
- Memoria de proyecto y búsqueda semántica.



## Consistencia de sesión y datos privados
Las operaciones asíncronas que pueden mostrar datos privados (biblioteca, memoria, lista del historial, apertura de chat y Code Studio) capturan el propietario y descartan resultados cuando cambia la sesión o se inicia una solicitud más reciente. El envío de adjuntos mantiene fijo el propietario y el conversation ID durante su flujo. Estos controles reducen errores de interfaz; la autorización efectiva sigue dependiendo de RLS en PostgreSQL y políticas de storage.objects, no de los filtros del navegador.
