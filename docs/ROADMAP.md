# Hoja de ruta

## Fase 1 · Interfaz y publicación

- [x] Interfaz responsive con chat, Skills, archivos, memoria, modelos y complementos.
- [x] Catálogo de modelos multi-proveedor.
- [x] Formularios de registro y acceso con UI Turnstile preparada.
- [x] Configuración estática de Netlify preparada mediante `netlify.toml`.
- [x] URL oficial indicada: https://mincoreaistudio.netlify.app/.
- [ ] Despublicar la implementación existente de GitHub Pages desde Settings → Pages.

## Fase 2 · Cuentas y seguridad

- [x] Esquema Supabase y tablas privadas con RLS.
- [x] Bucket privado `user-files` y políticas por propietario.
- [x] Función `login-by-number` desplegada con sesión de usuario y sin revelar el correo.
- [x] Registro por correo simplificado; número de cuenta asignado automáticamente.
- [x] Inicio de sesión mediante número o correo para el primer acceso.
- [ ] Crear widget Cloudflare Turnstile.
- [ ] Guardar Site Key en `assets/js/config.js`.
- [ ] Activar CAPTCHA en Supabase Auth con Turnstile Secret Key.
- [ ] Probar alta, confirmación de correo, login por número, cierre y recuperación.
- [ ] Añadir rate limiting específico a la entrada pública `login-by-number`.
- [ ] Revisar la función preexistente `public.rls_auto_enable()` señalada por Security Advisor.

## Fase 3 · Multi-IA

- [x] Catálogo Gemini, Groq y OpenRouter.
- [x] IDs Gemini indicados y probados por el propietario del proyecto.
- [x] Modelos Groq y OpenRouter añadidos.
- [x] Edge Function `ai-gateway` desplegada y activa.
- [ ] Configurar `GEMINI_API_KEY`, `GROQ_API_KEY` y `OPENROUTER_API_KEY`.
- [ ] Probar llamadas reales a los proveedores.
- [ ] Añadir cuotas, límites, rate limiting y panel de consumo.
- [ ] Implementar envío de imágenes y PDFs a modelos multimodales.

## Fase 4 · Memoria, archivos y Skills

- [x] Tablas de memoria, archivos y Skills con RLS.
- [x] Importar y guardar Skills personales desde la web.
- [x] Manifiesto con cuatro Skills integradas.
- [x] Edge Function `skills-catalog-sync` desplegada y activa.
- [x] Workflow GitHub Actions de sincronización preparado.
- [x] Configurar el mismo `MINDCORE_SKILLS_SYNC_SECRET` en Supabase y GitHub Actions.
- [x] Verificar cuatro Skills integradas sincronizadas en Supabase.
- [ ] Implementar carga/descarga real de archivos y memoria persistente.

## Fase 5 · Catálogo independiente de complementos

- [x] Vista Complementos separada de Skills y modelos.
- [x] Formulario para registrar metadatos de complementos propios.
- [x] Migración SQL `0003_plugin_catalog.sql` aplicada en Supabase; tabla con RLS y permisos limitados a usuarios autenticados.
- [ ] Probar listado y registro de complementos con RLS.
- [ ] Diseñar un proceso administrativo de aprobación y publicación.
- [ ] Implementar adaptadores reales para integraciones aprobadas.

## Reglas de avance

Un código fuente en GitHub no significa que una clave esté configurada ni que una llamada externa haya sido probada. Los complementos solo se consideran funcionales cuando cuentan con adaptador de servidor, permisos y pruebas reales.
