# Despliegue de MindCore

## Única URL oficial

**https://mincoreaistudio.samugithub.workers.dev/**

Worker: `mincoreaistudio`  
Rama de producción: `main`  
Configuración: `wrangler.jsonc`  
Assets: `assets.directory = "./"`  
Exclusiones: `.assetsignore`

No se deben crear ni comunicar direcciones alternativas para mostrar cambios. La validación pública del producto se realiza siempre en la URL oficial.

## Estado verificado · 25–26 de diciembre de 2026

- Repositorio canónico: `Samuell-fb/Samuell-fb-MindCore-AI-Programming`.
- Rama de trabajo: `feature/mindcore-next-phase`.
- PR #2: abierto como borrador; no fusionado.
- HEAD de la rama antes de esta actualización documental: `614acf9f2406578dd8521d5c4c2764e3cbb9c2ba`.
- GitHub Actions push #213 para la corrección de rutas HF: **SUCCESS**.
- Cloudflare API: el deployment de producción más reciente consultado se creó el 23 de diciembre de 2026 a las 02:33 UTC.
- El frontend de la rama de continuación no se ha integrado en producción.

## Supabase Edge Functions activas

| Función | Versión observada | Estado / alcance |
|---|---:|---|
| `ai-gateway` | 16 | Activa; reconoce OpenRouter Free Router, DeepSeek/DeepInfra, Kimi/Together y GLM/Fireworks. La inferencia HF que puede generar cargos está protegida. |
| `login-by-number` | 10 | Activa; CORS mediante lista de orígenes permitidos, sin comodín. |
| `three-d-gateway` | 1 | Activa; inspecciona esquemas de Spaces, no genera modelos. |
| `skills-catalog-sync` | 8 | Activa. |

La inspección del código activo de `login-by-number` v10 confirma que el cambio de CORS ya se desplegó. La respuesta HTTP OPTIONS desde un navegador real no se ha certificado en esta sesión, por lo que esa comprobación sigue pendiente.

## Flujo de publicación controlado

1. Mantener el trabajo de código en `feature/mindcore-next-phase`.
2. Revisar diff, migraciones, secretos y compatibilidad de Edge Functions. Las migraciones de proyectos y tareas 3D de esta fase ya se aplicaron en Supabase.
3. Ejecutar GitHub Actions y corregir todos los fallos.
4. Completar E2E con dos cuentas: Auth/CAPTCHA, chats, memoria, archivos, Storage y Code Studio.
5. Probar Android y escritorio en la URL oficial después de integrar los cambios.
6. Revisar y aprobar el PR #2.
7. Integrar a `main` únicamente cuando se cumplan los criterios de aceptación.
8. Confirmar el deployment del Worker `mincoreaistudio` y verificar la misma URL oficial.

No se debe presentar una compilación de desarrollo como producción.

## Secretos y configuración

- `HF_TOKEN` debe guardarse en Supabase Edge Function Secrets. No enviarlo por chat, navegador o GitHub.
- Hugging Face Inference Providers requiere créditos o un plan compatible para inferencia; `HF_INFERENCE_ALLOW_PAID=true` solo debe activarse después de que el propietario autorice el gasto.
- `GEMINI_API_KEY`, `GROQ_API_KEY` y `OPENROUTER_API_KEY` solo se almacenan en Supabase Edge Function Secrets.
- No guardar `service_role` ni claves secretas en el frontend.

## GitHub

El repositorio permanece público por decisión expresa del propietario. No se requiere ningún cambio de visibilidad. El texto recomendado para GitHub About está en `docs/GITHUB_ABOUT_DESCRIPTION.md`; la conexión disponible no permite escribir el metadato Description del repositorio.

## Migraciones ya aplicadas

- `20261223010515_chat_history_persistence`
- `20261226001710_restrict_rls_auto_enable_execute`
- `20261226003035_index_messages_user_id`

No se deben volver a aplicar manualmente.
