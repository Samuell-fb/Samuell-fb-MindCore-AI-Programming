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

 
## Módulos de archivos y desarrollo (23 de diciembre de 2026)

### Mis archivos
- Vista de biblioteca en index.html.
- app.js consulta metadata propia en public.user_files y maneja carga/descarga/preview/eliminación.
- Los objetos se guardan en user-files bajo el prefijo UUID del propietario.
- Descargas con URL firmada temporal, creada al momento de la solicitud.
- HTML y código subidos se muestran como texto en la biblioteca; el navegador no ejecuta esos archivos desde la biblioteca.
- Políticas RLS y Storage siguen siendo la frontera de autorización.

### Code Studio
- assets/js/code-studio.js administra archivos HTML/CSS/JS y otros formatos de texto/código.
- Usa una clave localStorage distinta por UUID para borradores y una clave separada para guest.
- La sincronización remota guarda cada archivo en user-files/code-studio bajo el prefijo del propietario.
- Vista previa compilada en memoria como srcdoc de iframe sandbox.
- Solo se añade allow-scripts cuando la persona lo activa; no se añade allow-same-origin. CSP bloquea connect-src, frame-src, object-src, form-action y recursos externos.
- La vista previa es para prototipos HTML, no es terminal ni contenedor aislado de ejecución de código arbitrario en servidor.

### Despliegue
- code-studio.js y los cambios de frontend pertenecen a feature/mindcore-next-phase.
- La rama main y el Worker de producción no deben considerarse actualizados hasta merge y confirmación del deployment de Cloudflare.
