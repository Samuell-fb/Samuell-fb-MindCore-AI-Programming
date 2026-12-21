# Skills y complementos de MindCore

MindCore organiza las Skills en dos grupos:

- **Catálogo predefinido:** instrucciones revisadas por el proyecto y visibles para las cuentas autenticadas.
- **Biblioteca personal:** Skills creadas o importadas por cada usuario. Se almacenan como privadas y solo su propietario puede consultarlas.

## Agregar una Skill desde la web

1. Inicia sesión en MindCore.
2. Abre **Skills de IA**.
3. Pulsa **Crear Skill** o **Importar SKILL.md**.
4. Escribe el nombre, la descripción y las instrucciones, o selecciona un archivo Markdown.
5. MindCore envía esos campos a Supabase, tabla `public.skills`.
6. El catálogo vuelve a consultar Supabase y muestra las Skills que RLS permite ver.

Las Skills personales se guardan como `origin = custom`, `owner_id = auth.uid()` y `is_public = false`. No se publican automáticamente para todas las cuentas.

## Estructura de un paquete completo

```text
mi-skill/
├── SKILL.md                 # Obligatorio: nombre, descripción e instrucciones
├── references/              # Documentación y guías complementarias
├── assets/                  # Plantillas, imágenes y datos de ejemplo
└── scripts/                 # Código fuente opcional, nunca autoejecutado
```

La primera versión de MindCore guarda el contenido de `SKILL.md` en `public.skills.instructions_md`. La carga de paquetes ZIP y el almacenamiento de `references/`, `assets/` y `scripts/` en el bucket privado de Supabase todavía están pendientes.

## Formato de SKILL.md

Usa el archivo `skills/templates/SKILL.md` como plantilla. El encabezado YAML inicial debe incluir:

```yaml
---
name: Mi Skill
description: Qué tarea ayuda a completar.
---
```

Después describe objetivo, cuándo utilizarla, procedimiento, reglas y formato de salida.

## Catálogo predefinido en Supabase

Las Skills integradas usan `origin = builtin`, `owner_id = NULL` e `is_public = true`. Una migración SQL revisable carga las cuatro Skills iniciales desde el repositorio al catálogo. Esa migración debe aprobarse y aplicarse en Supabase para que el catálogo integrado se alimente desde la base de datos.

## Seguridad

- No incluyas contraseñas, tokens, API keys ni datos privados.
- El contenido importado se considera no confiable y debe revisarse.
- Los scripts y binarios no se ejecutan al importarse.
- Publicar una Skill personal en el catálogo global requiere revisión y autorización por separado.
- Los complementos externos o conectores son integraciones con permisos explícitos, no Skills ni código que deba ejecutarse automáticamente.
