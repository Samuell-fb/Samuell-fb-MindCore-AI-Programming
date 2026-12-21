# MindCore AI Programming

Plataforma web de programación asistida por IA, con arquitectura multi-proveedor, Skills reutilizables, memoria por usuario y archivos privados.

## Estado actual

**Fase 1: interfaz inicial.** El proyecto contiene una interfaz HTML5/CSS/JavaScript responsive y una configuración pública de conexión a Supabase. La vista previa permite navegar, seleccionar Skills y adjuntar archivos localmente. Todavía no ejecuta solicitudes a modelos ni almacena archivos o conversaciones.

- Repositorio: privado.
- Backend previsto: Supabase.
- Interfaz: HTML5, CSS y JavaScript sin framework.
- Modelos previstos: Gemini, Groq y OpenRouter.
- Skills: predefinidas y personalizadas.
- Idioma inicial: español.

## Ejecutar la interfaz

Abre **index.html** con un servidor estático local. También puedes desplegar el contenido en un hosting estático compatible. La comprobación de Supabase necesita conexión a internet.

## Estructura

~~~text
/
├── index.html
├── assets/
│   ├── css/styles.css
│   └── js/
│       ├── config.js
│       └── app.js
├── docs/
│   ├── ARCHITECTURE.md
│   └── ROADMAP.md
├── skills/
│   └── frontend-builder/SKILL.md
└── supabase/
    └── migrations/0001_core_schema.sql
~~~

## Seguridad importante

- La clave sb_publishable incluida en el frontend es una clave publicable de Supabase. No concede permisos por sí sola: la seguridad depende de RLS y de las políticas de Storage.
- Nunca pongas claves secretas de proveedores de IA, service_role o claves sb_secret en assets/js/config.js.
- Los proveedores de IA se invocarán mediante Supabase Edge Functions.
- Los archivos tendrán un bucket privado y rutas por usuario.
- La migración SQL es un borrador versionado. **Aún no se ha ejecutado en el proyecto remoto.**
- CAPTCHA requiere crear un sitio de Cloudflare Turnstile y configurar su clave secreta en Supabase.

## Siguientes pasos

Consulta docs/ROADMAP.md y docs/ARCHITECTURE.md. Antes de aplicar la migración remota se revisarán juntos el SQL y las políticas de acceso.

## Skills

Las Skills siguen el formato abierto basado en carpetas con SKILL.md. Consulta skills/frontend-builder/SKILL.md como ejemplo inicial.