# Arquitectura de MindCore AI Programming

## Diagrama lógico

```text
Navegador (HTML5 / CSS3 / JavaScript)
  ├─ Supabase Auth (sesión y JWT)
  ├─ Supabase PostgreSQL (datos con RLS)
  ├─ Supabase Storage (bucket privado user-files)
  └─ Supabase Edge Functions
       ├─ login-by-number
       ├─ skills-catalog-sync
       └─ ai-gateway
            ├─ Google AI Studio / Gemini
            ├─ Groq
            └─ OpenRouter

Cloudflare Worker mincoreaistudio sirve el frontend público.
```

## Responsabilidades

### Frontend
- `index.html`: estructura y vistas.
- `assets/css/styles.css`: diseño y adaptación responsive.
- `assets/js/config.js`: URL/clave publicable de Supabase, Site Key de Turnstile y opciones públicas.
- `assets/js/app.js`: autenticación, navegación, Skills, complementos y vistas generales.
- `assets/js/chat-experience.js`: chat, previews, extracción y subida privada de adjuntos, enrutamiento y estado de sesión del chat.
- `assets/js/models.js`: catálogo público de modelos.

El frontend nunca debe contener API keys privadas ni la clave de servicio de Supabase.

### Supabase PostgreSQL
- `profiles`: número de cuenta y perfil mínimo.
- `conversations`: conversaciones por propietario.
- `messages`: mensajes asociados a conversación/usuario.
- `memories`: recuerdos privados.
- `user_files`: metadata y rutas Storage.
- `skills`: catálogo integrado y biblioteca personal.
- `plugins`: catálogo/metadata de integraciones.

RLS debe ser el control principal de acceso a filas. Operaciones privilegiadas deben validar sesión, propietario y alcance antes de usar una clave de servicio.

### Supabase Storage
El bucket `user-files` es privado. Los objetos se guardan bajo el prefijo del UUID del propietario. Para mostrar o descargar objetos privados se usa un cliente autenticado o una URL firmada temporal. No convertir adjuntos privados en URLs públicas.

### Edge Functions
- `login-by-number`: autentica con número de cuenta o correo y contraseña, además del token CAPTCHA.
- `skills-catalog-sync`: sincroniza el catálogo de Skills predefinidas.
- `ai-gateway`: valida JWT, modelo, conversación y adjuntos; obtiene archivos privados, enruta solicitudes y normaliza respuestas.

El gateway es la frontera de servidor para API keys de proveedores. El diseño de PR #1 usa una clave privilegiada solo para insertar respuestas del asistente, porque la política RLS actual permite al cliente insertar mensajes del usuario, no mensajes assistant.

### Cloudflare
El Worker `mincoreaistudio` sirve la página publicada desde workers.dev. Los cambios de ramas feature no deben considerarse desplegados hasta que se integren a la rama de producción y Cloudflare confirme el nuevo deployment.

## Extensiones futuras, no implementadas aún
- Adaptador Hugging Face para modelos de lenguaje.
- Adaptadores de generación 3D desde Hugging Face Spaces.
- AI Agent Orchestrator y cola de tareas persistentes.
- Code Studio con sandbox aislado.
- Pipeline de archivos generados por IA.
- Memoria de largo plazo con controles de usuario.
