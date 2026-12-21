# MindCore AI Programming

Plataforma web de programación asistida por IA, con arquitectura multi-proveedor, Skills reutilizables, memoria por usuario y archivos privados.

## Estado actual

**Fase 1: interfaz inicial publicada. Fase 2: esquema base aplicado.** La interfaz HTML5/CSS/JavaScript es responsive. El esquema de Supabase incluye perfiles con número de usuario, conversaciones, mensajes, memoria, metadatos de archivos y Skills. El chat aún no llama a modelos y la interfaz todavía no guarda conversaciones ni sube archivos.

- Repositorio: privado.
- Backend: Supabase (proyecto activo; esquema inicial aplicado).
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
- El bucket privado `user-files` está creado con políticas por carpeta de usuario; la carga real desde la interfaz aún está pendiente.
- La migración `0001_core_schema.sql` se aplicó en el proyecto remoto el 21 de diciembre de 2026.
- RLS está habilitado en `private.account_directory`; su política de lectura permite el rol `service_role`.
- CAPTCHA requiere crear un sitio de Cloudflare Turnstile y configurar su clave secreta en Supabase.

## Revisión de seguridad pendiente

El auditor de Supabase todavía señala la función preexistente `public.rls_auto_enable()` como `SECURITY DEFINER` ejecutable por `anon` y `authenticated`. Debe revisarse por separado antes de publicar funciones adicionales.

## Siguientes pasos

Consulta docs/ROADMAP.md y docs/ARCHITECTURE.md. El siguiente paso es cerrar la revisión de seguridad de `private.account_directory` antes de activar las cuentas.

## Skills

Las Skills siguen el formato abierto basado en carpetas con SKILL.md. Consulta skills/frontend-builder/SKILL.md como ejemplo inicial.