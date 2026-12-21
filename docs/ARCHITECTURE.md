# Arquitectura de MindCore AI Programming

## Componentes
- Frontend HTML5/CSS/JavaScript, servido por Netlify.
- Supabase Auth, PostgreSQL, Storage y Edge Functions.
- Proveedores IA: Google AI Studio, Groq y OpenRouter.

## Estado desplegado
Página pública:
https://mincoreaistudio.netlify.app/

Edge Functions activas:
- `ai-gateway` (JWT requerido): valida sesión Supabase y envía el prompt al proveedor seleccionado.
- `skills-catalog-sync` (secreto propio): recibe el manifiesto de GitHub Actions y sincroniza Skills integradas.
- `login-by-number` (pre-login): resuelve un número de usuario en el servidor, valida la contraseña con Supabase Auth y devuelve una sesión sin revelar el correo.

## Cuentas y números
El usuario se registra con correo y contraseña. Un trigger crea su perfil y asigna un número único. Para iniciar sesión, la web llama a `login-by-number` con número, contraseña y token CAPTCHA. El directorio de identidad se consulta exclusivamente en el servidor y el correo nunca se devuelve al navegador.

El correo sigue siendo necesario para confirmación y recuperación. Los números de usuario no son secretos ni sustituyen la contraseña.

## IA
Se recomienda una clave por proveedor:
- `GEMINI_API_KEY` para Gemini.
- `GROQ_API_KEY` para GPT OSS y Qwen alojados en Groq.
- `OPENROUTER_API_KEY` para los modelos OpenRouter.

Las claves se configuran en Supabase Edge Function Secrets. Nunca se publican en el frontend.

El gateway actualmente acepta mensajes de texto. Los adjuntos e imágenes/PDFs aún no se transmiten al proveedor.

## Skills
Las Skills son instrucciones Markdown. El usuario puede importar un `SKILL.md` y guardarlo como registro privado. Las Skills integradas se describen en `skills/catalog.json` y se sincronizan desde GitHub Actions a Supabase. La función está desplegada y las cuatro Skills integradas ya aparecen en la tabla de Supabase; el secreto compartido debe mantenerse para futuras sincronizaciones.

## Complementos
Los complementos son integraciones con permisos, scopes y conectores propios. Se mantienen separados de las Skills y los modelos. La vista y el formulario ya existen. La migración `0003_plugin_catalog.sql` está aplicada en Supabase; `public.plugins` tiene RLS y los permisos anónimos fueron revocados. Los registros personalizados permanecen privados y pendientes.

El catálogo guarda metadatos, nunca API keys ni tokens. Registrar una ficha no ejecuta código. Una integración funcional requiere un adaptador de servidor revisado y autorización explícita.

## Seguridad pendiente
- Activar Turnstile en Auth y guardar la Site Key pública en el frontend.
- Configurar las tres claves de proveedor.
- Configurar el mismo secreto de sincronización en Supabase y GitHub Actions.
- Probar el listado y registro de complementos con una cuenta autenticada.
- Añadir rate limits y revisar las alertas de Security Advisor.
- Integrar archivos reales, memoria persistente y entrada multimodal.
