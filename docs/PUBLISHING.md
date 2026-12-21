# Publicación de MindCore

## Plataforma oficial

**Netlify es ahora el alojamiento oficial del frontend.**

URL indicada para MindCore:
https://mincoreaistudio.netlify.app/

Repositorio fuente:
https://github.com/Samuell-fb/Samuell-fb-MindCore-AI-Programming

El repositorio de GitHub permanece como código fuente. Netlify debe estar conectado a ese repositorio y publicar la rama `main` para recibir automáticamente los cambios futuros.

## Configuración de construcción

La aplicación es HTML, CSS y JavaScript estático. El archivo `netlify.toml` ya define:
- Base directory: raíz del repositorio (vacío).
- Build command: copia `index.html` y `assets/` a una carpeta limpia `dist/`.
- Publish directory: `dist`.
- Production branch: `main`.

En Netlify → Project configuration → Build & deploy → Build settings, deja que Netlify lea `netlify.toml` o establece esos mismos valores. No coloques API Keys ni claves privadas de Supabase en las variables públicas del sitio.

## GitHub Pages

GitHub Pages deja de ser el alojamiento de MindCore. Se retiró su workflow de publicación para evitar nuevos despliegues desde GitHub Actions.

Para quitar el sitio que ya está publicado:
1. Abre el repositorio en GitHub.
2. Entra a Settings → Pages.
3. En el bloque GitHub Pages, junto a “Your site is live at”, abre el menú de tres puntos.
4. Pulsa **Unpublish site** y confirma.

Esto elimina el despliegue actual de Pages, pero conserva el repositorio y su contenido. También se puede cambiar la fuente de publicación a `None` para quitar la configuración de Pages.

## Seguridad

- `sb_publishable_...` es una clave pública para uso del frontend con RLS y políticas correctas.
- `GEMINI_API_KEY`, `GROQ_API_KEY` y `OPENROUTER_API_KEY` solo se guardan en Supabase Edge Function Secrets.
- El secreto de sincronización de Skills se guarda en Supabase y GitHub Actions Secrets.
- Nunca publiques `sb_secret`, `service_role`, contraseñas ni tokens.
