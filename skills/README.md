# Skills de MindCore

Este directorio es el punto de entrada para agregar Skills al catálogo de MindCore.

## Agregar una Skill

1. Copia `templates/SKILL.md`.
2. Cambia el nombre, descripción e instrucciones.
3. En la aplicación, inicia sesión y usa **Skills de IA → Importar SKILL.md**.
4. MindCore valida el archivo y lo guarda en `public.skills` de Supabase como Skill personalizada privada.
5. La aplicación vuelve a consultar Supabase y muestra la Skill en tu catálogo personal.

La tabla existente aplica RLS: una cuenta solo puede insertar, consultar, actualizar y borrar sus propias Skills. Las Skills predefinidas públicas se pueden consultar, pero las Skills importadas no se publican automáticamente para otras personas.

## Formato

Cada Skill debe tener un bloque YAML inicial simple:

```md
---
name: Mi Skill
description: Qué tarea resuelve.
---

# Instrucciones

Describe el rol, el objetivo, el flujo de trabajo y las restricciones.
```

El archivo se guarda como texto Markdown. MindCore no ejecuta scripts incluidos dentro de una Skill. No pongas contraseñas, tokens ni API keys en los archivos.

## Catálogo público y complementos

La tabla `public.skills` ya permite guardar Skills integradas y personales. Para publicar Skills de usuarios en un catálogo compartido hace falta un flujo separado de revisión y aprobación del servidor; no se publican automáticamente para evitar que instrucciones no revisadas lleguen a todas las cuentas.

Los complementos externos (proveedores o conectores) son otra categoría. Se deben registrar como integraciones con permisos explícitos, no como Skills ni como código ejecutable importado.
