# Despliegue de MindCore

## Producción
- Worker: `mincoreaistudio`
- URL: https://mincoreaistudio.samugithub.workers.dev/
- Rama de producción: `main`
- Configuración: `wrangler.jsonc`
- Assets: `assets.directory = "./"`
- Exclusiones: `.assetsignore`

Cloudflare Workers Builds ejecuta `npx wrangler deploy` en `main`. El comando de Preview en la rama de desarrollo es `npx wrangler preview`; `wrangler.jsonc` debe mantener `"previews": {}`.

## Flujo seguro recomendado
1. Trabajar en rama feature.
2. Revisar diff y comprobar que no hay claves ni archivos privados.
3. Ejecutar comprobaciones de sintaxis, pruebas y compilación Preview.
4. Revisar PR, migraciones y cambios de Edge Functions.
5. Aplicar migraciones solo después de respaldo y revisión.
6. Desplegar Edge Functions necesarias y comprobar logs.
7. Fusionar el PR a `main` después de aprobar la revisión.
8. Confirmar build exitoso en Cloudflare y probar la URL pública.

## Estado actual
- La corrección de Wrangler con Static Assets y `previews: {}` ya llegó a `main` y Cloudflare confirmó un despliegue exitoso.
- Los módulos Code Studio, AI Agents, 3D Studio y el nuevo adaptador Hugging Face están en `feature/chat-history-persistence`; no deben considerarse desplegados en producción hasta que se fusione el PR.
- La migración de historial en ese PR todavía requiere revisar/aplicar en Supabase.
- El adapter Hugging Face requiere `HF_TOKEN` en Edge Function Secrets y una llamada real de prueba.

No cambies el Worker a una rama feature para intentar publicar cambios no revisados.
