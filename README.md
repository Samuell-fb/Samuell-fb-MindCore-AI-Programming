# MindCore AI Programming

Plataforma web de programación asistida por IA, con arquitectura multi-proveedor, Skills reutilizables, memoria por usuario y archivos privados.

## Estado actual

La interfaz HTML5/CSS/JavaScript está en el repositorio y es responsive. Supabase ya tiene el esquema base, políticas RLS y el bucket privado de archivos.

**Implementado en el repositorio:**
- Interfaz web responsive: chat, Skills, archivos, memoria y catálogo de modelos.
- UI de cuenta por correo y contraseña con Supabase Auth.
- Importación de archivos `SKILL.md` y guardado de Skills personales en `public.skills`.
- Catálogo de cuatro Skills integradas en `skills/catalog.json`.
- Workflow de GitHub Actions que puede enviar las Skills del repositorio a Supabase cuando se configuren la función y sus secretos.
- Catálogo de modelos de Gemini y Groq con IDs de API documentados.
- Código fuente de las Edge Functions `ai-gateway` y `skills-catalog-sync`.
- Workflow de GitHub Pages que prepara únicamente el frontend para publicar.

**Todavía pendiente de activar o completar:**
- Desplegar las Edge Functions de Supabase y configurar sus secretos.
- Añadir la Site Key de Turnstile y activar CAPTCHA en Supabase Auth.
- Probar registro, inicio de sesión y recuperación de cuenta.
- Implementar inicio de sesión por número de usuario. Actualmente el número se muestra después de iniciar sesión con correo.
- Añadir límites de uso y rate limiting al enrutador de IA.
- Implementar carga y descarga real de archivos y memoria persistente.
- Activar GitHub Pages y verificar la URL final.

## Modelos configurados en el catálogo

| Modelo | Proveedor | ID enviado a la API |
| --- | --- | --- |
| Gemini 3.8 Flash | Google AI Studio | `gemini-3.8-flash` |
| Gemini 3.5 Flash-Lite | Google AI Studio | `gemini-3.5-flash-lite` |
| GPT OSS 20B | Groq | `openai/gpt-oss-20b` |
| GPT OSS 120B | Groq | `openai/gpt-oss-120b` |
| Qwen 3.8 27B | Groq | `qwen/qwen3.8-27b` |
| Gemini 4 Hydrogen | Google AI Studio | Pendiente de confirmar el ID oficial |

El selector mantiene desactivados los modelos sin un identificador de API verificado.

## Estructura

```text
/
├── index.html
├── assets/
│   ├── css/styles.css
│   └── js/
│       ├── config.js
│       ├── models.js
│       └── app.js
├── docs/
│   ├── API_KEYS.md
│   ├── ARCHITECTURE.md
│   ├── PUBLISHING.md
│   └── ROADMAP.md
├── skills/
│   ├── catalog.json
│   ├── README.md
│   ├── templates/SKILL.md
│   ├── frontend-builder/SKILL.md
│   ├── code-reviewer/SKILL.md
│   ├── database-planner/SKILL.md
│   └── programming-tutor/SKILL.md
└── supabase/
    ├── migrations/
    └── functions/
        ├── ai-gateway/index.ts
        └── skills-catalog-sync/index.ts
```

## Skills y catálogo

Consulta [skills/README.md](skills/README.md). Para agregar una Skill al catálogo integrado, crea una carpeta dentro de `skills/`, añade su `SKILL.md` y registra sus metadatos y ruta en `skills/catalog.json`.

El workflow `.github/workflows/sync-skills-catalog.yml` lee el manifiesto y envía el contenido a `skills-catalog-sync`. Cuando la función esté desplegada y los secretos configurados, Supabase lo guardará como Skill integrada pública. Las Skills importadas desde la aplicación son privadas de la cuenta y no se publican automáticamente.

Las Skills son instrucciones Markdown, no plugins ejecutables. Los complementos e integraciones externas necesitan permisos y conectores propios.

## Configurar claves y publicar

- Sigue [docs/API_KEYS.md](docs/API_KEYS.md) para configurar Gemini, Groq y Turnstile en los lugares correctos.
- Sigue [docs/PUBLISHING.md](docs/PUBLISHING.md) para activar GitHub Pages sin cambiar la privacidad del repositorio principal.
- Nunca pongas claves secretas, `service_role` o `sb_secret` en el frontend ni en Git.

## Seguridad pendiente

El auditor de Supabase sigue señalando la función preexistente `public.rls_auto_enable()` como `SECURITY DEFINER` ejecutable por `anon` y `authenticated`. Debe revisarse por separado antes de considerar el backend listo para producción.
