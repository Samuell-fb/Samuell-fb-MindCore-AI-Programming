# Despliegue de MindCore

## Producción
- Worker: `mincoreaistudio`
- URL: https://mincoreaistudio.samugithub.workers.dev/
- Rama de producción: `main`
- Configuración: `wrangler.jsonc`
- Assets: `assets.directory = "./"`
- Exclusiones: `.assetsignore`

Cloudflare Workers Builds está conectado al repositorio de GitHub. Los commits de la rama configurada disparan builds; los commits del PR pueden producir un Preview independiente. Una Preview no promueve código a producción.

## Estado observado el 25–26 de diciembre de 2026
- El Worker de producción existe y mantiene la URL oficial.
- El último deployment de producción consultado por API fue el 23 de diciembre de 2026 a las 02:33 UTC.
- Cloudflare comentó un Preview del PR #2 para el commit `a8ccb7db0a7af99157b24e6b8f11fd394351a2f1` el 24 de diciembre a las 00:52 UTC.
- Esta sesión agregó nuevos commits a la rama; el resultado Preview del último commit debe confirmarse en el comentario de Cloudflare del PR.
- No se hizo un despliegue manual de producción.
- PR #2 continúa abierto como borrador; `main` no se ha actualizado con esta rama.

## Flujo seguro de publicación
1. Trabajar en `feature/mindcore-next-phase`.
2. Revisar el diff, secretos, configuración y migraciones.
3. Ejecutar GitHub Actions y corregir fallos.
4. Abrir Preview de Cloudflare y probar Android/escritorio.
5. Ejecutar E2E con dos cuentas para chats, memoria, archivos y almacenamiento.
6. Revisar y aprobar PR #2.
7. Antes de fusionar, confirmar compatibilidad de migraciones/Edge Functions con producción.
8. Fusionar solamente con aprobación explícita.
9. Confirmar el nuevo deployment de producción y probar la URL oficial.

## Supabase
- La migración de historial está registrada en producción como `20261223010515_chat_history_persistence`; el archivo de la rama usa ahora ese mismo timestamp.
- La migración `20261226001710_restrict_rls_auto_enable_execute` ya se aplicó y verificó en el proyecto.
- No vuelvas a aplicar esas migraciones manualmente.
- La clave `HF_TOKEN` y claves de proveedores deben permanecer solo en Edge Function Secrets.

## Privacidad del repositorio
GitHub reportó el repositorio como público durante esta revisión. Para cambiarlo a privado, primero verifica en GitHub Settings → Applications → Installed GitHub Apps que Cloudflare Workers & Pages tenga acceso a este repositorio (no solo a repositorios públicos). Después cambia la visibilidad desde GitHub Settings → General → Danger Zone y valida que Cloudflare conserve acceso y siga generando Previews. La acción GitHub disponible en esta sesión no permite cambiar la visibilidad.

## Integración de GitHub About
El conector usado aquí puede leer/editar archivos, pero no el campo About/Description del repositorio. Usa el texto de `docs/GITHUB_ABOUT_DESCRIPTION.md` y actualízalo manualmente en GitHub.


## Revisión de Preview y seguridad · 26 de diciembre de 2026
El workflow de calidad ahora comprueba la sintaxis JavaScript, regresiones estáticas y tipos de las cuatro Edge Functions activas. La migración 20261226003035_index_messages_user_id está aplicada en Supabase y su índice se verificó. El cambio de CORS de login-by-number todavía está solo en la rama, no en la versión desplegada de Supabase. El PR #2 sigue Draft y no se ha promovido a producción. Verificar que la nueva ejecución CI y el build Preview correspondan al último SHA antes de la revisión final.


## Build Preview más reciente · 26 de diciembre de 2026

El commit `9dd5fe90e336f2f5fa292d68f8ef8e238448e571` generó Cloudflare Preview build `4f630e72-b580-4418-95fd-e63581db23ac`, con resultado SUCCESS. Preview estable: `https://feature-mindcore-next-phase-mincoreaistudio.samugithub.workers.dev`. URL única de esa compilación: `https://35d4434f-mincoreaistudio.samugithub.workers.dev`. El Worker de producción sigue vinculado a `main` y no ha sido actualizado. El cambio de CORS de login-by-number permanece en la rama y requiere despliegue/verificación posterior.


## URL oficial frente a Preview · 26 de diciembre de 2026

**Producción (URL oficial que se conserva):** https://mincoreaistudio.samugithub.workers.dev/

**Preview de la rama de desarrollo:** https://feature-mindcore-next-phase-mincoreaistudio.samugithub.workers.dev

El Preview build `b226eaa6-39b3-462b-94db-0d64bde9ace2` terminó SUCCESS para `50ad40f2dc5d64c7d7c159c783072d7141c00041`. El Worker oficial sigue con el despliegue creado el 23 de diciembre de 2026 porque el PR #2 aún no se ha integrado en `main`.

Supabase `login-by-number` se actualizó a la versión 10 con CORS restringido. La prueba de red OPTIONS no se pudo realizar desde el entorno de trabajo debido a resolución DNS; verificar desde un navegador servido por la URL oficial antes de cerrar QA de autenticación.
