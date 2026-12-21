# Publicación de MindCore

## Estado

**MindCore AI Programming está publicado y GitHub Pages confirmó un despliegue exitoso.**

URL pública:
https://samuell-fb.github.io/Samuell-fb-MindCore-AI-Programming/

Repositorio:
https://github.com/Samuell-fb/Samuell-fb-MindCore-AI-Programming

El repositorio es público porque GitHub Pages desde un repositorio privado requería un plan de pago superior. Por ello, los archivos fuente, documentación y migraciones son públicamente visibles. Nunca se deben añadir claves de proveedores, claves secretas de Supabase ni credenciales a GitHub.

## Despliegue automático

El workflow `.github/workflows/pages.yml` publica la web mediante GitHub Actions. Los cambios al frontend pueden activar una nueva publicación. Usa versiones actuales de las acciones compatibles con Node.js 24, valida los archivos críticos y publica un fallback para rutas profundas.

GitHub Pages sirve la interfaz estática; Supabase aloja Auth, la base de datos, Storage y Edge Functions. Los despliegues del frontend y del backend son independientes.

## Seguridad

- `sb_publishable_...` es una clave para uso público con RLS habilitado.
- `GEMINI_API_KEY`, `GROQ_API_KEY` y `OPENROUTER_API_KEY` solo se guardan en Supabase Edge Function Secrets.
- Los secretos de sincronización viven en Supabase y GitHub Actions Secrets.
- No publiques `sb_secret`, `service_role`, contraseñas ni tokens.
