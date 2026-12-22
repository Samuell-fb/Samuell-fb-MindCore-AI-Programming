# Publicación manual de MindCore en Netlify

## Fuente de verdad

El código fuente y los cambios viven en GitHub:

`Samuell-fb/Samuell-fb-MindCore-AI-Programming`

Los cambios de código se suben a GitHub. No se debe ejecutar un despliegue de Netlify desde el flujo de desarrollo.

## Preparar los archivos para una carga manual

1. Abre el repositorio en GitHub.
2. Selecciona **Code → Download ZIP** y descarga la rama `main`.
3. Extrae el ZIP en el dispositivo.
4. Crea una carpeta vacía para el sitio estático.
5. Copia dentro de esa carpeta únicamente:
   - `index.html`
   - la carpeta completa `assets/`
6. Comprueba que `index.html` quede directamente en la raíz de esa carpeta, junto a `assets/`.
7. En Netlify, abre el proyecto y usa el flujo de carga manual de una carpeta de sitio.

No subas las carpetas `supabase/`, `.github/`, `docs/` ni archivos de desarrollo al directorio público del sitio. El frontend solo necesita `index.html` y `assets/`; las Edge Functions y migraciones pertenecen a Supabase.

## Evitar publicaciones automáticas al hacer push

Si el proyecto continúa vinculado a GitHub, Netlify inicia despliegues automáticamente al recibir un push. Para administrar las publicaciones manualmente, en Netlify puedes desvincular el repositorio desde:

**Project configuration → Developer settings → Continuous deployment → Repository → Manage repository → Unlink repository**.

Esto desactiva la publicación continua por Git y permite subir versiones manualmente. La desvinculación no borra el repositorio de GitHub. Revisa la documentación oficial de Netlify antes de confirmar, ya que también elimina las claves de despliegue y build hooks asociados.

## Aviso sobre créditos

Una publicación de producción de Netlify consume actualmente **15 créditos**. El sistema de carga manual no evita ese coste. Cuando el saldo mensual del equipo se agota, los proyectos quedan pausados y no se pueden publicar nuevos cambios en producción hasta que vuelva a haber créditos disponibles. La carga manual solo cambia quién inicia la publicación; no elimina el límite de créditos.

Documentación oficial:
- https://docs.netlify.com/deploy/create-deploys/
- https://docs.netlify.com/build/git-workflows/repo-permissions-linking/
- https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/billing-faq-for-credit-based-plans/
