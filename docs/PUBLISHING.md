# Publicar MindCore

## Qué publica el workflow

El workflow `.github/workflows/pages.yml` publica únicamente:
- `index.html`
- `assets/`

No copia al sitio web `docs/`, `skills/`, `supabase/` ni los archivos de GitHub Actions. El repositorio principal permanece privado. El código HTML y JavaScript del frontend será visible para quien visite el sitio, como ocurre con cualquier aplicación web ejecutada en el navegador.

## Activar GitHub Pages

1. Abre el repositorio en GitHub.
2. Entra en **Settings → Pages**.
3. En **Build and deployment**, selecciona **GitHub Actions** como fuente.
4. Guarda el cambio.
5. Abre **Actions**, selecciona **Publish MindCore frontend to GitHub Pages** y ejecuta **Run workflow** si el primer despliegue no se inicia automáticamente.
6. Abre la URL que GitHub muestre en **Settings → Pages** o en el resultado de la ejecución.

## Requisito del plan

GitHub Pages desde un repositorio privado requiere un plan que admita publicación desde repositorios privados (por ejemplo, GitHub Pro para una cuenta personal). En GitHub Free, Pages se ofrece para repositorios públicos. No cambies la visibilidad del repositorio principal para intentar publicar: eso haría público su código y documentación.

Si el plan actual no permite publicar Pages desde el repositorio privado, habrá que elegir otro hosting compatible o autorizar un repositorio separado que contenga solo los archivos del frontend. No se crea ese segundo repositorio sin autorización.

## Importante

La web estática y el backend son despliegues distintos:
- GitHub Pages sirve la interfaz.
- Supabase proporciona autenticación, base de datos, almacenamiento y Edge Functions.
- Publicar la web no despliega automáticamente ninguna Edge Function ni configura las API keys.

El workflow de Pages ya está en el repositorio, pero el sitio no debe considerarse publicado hasta que GitHub confirme una URL de despliegue exitosa.
