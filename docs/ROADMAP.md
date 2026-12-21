# Hoja de ruta

## Fase 1 · Interfaz HTML5

- [x] Interfaz adaptable para móvil y escritorio.
- [x] Navegación: chat, Skills, archivos, memoria y modelos.
- [x] Catálogo dinámico de modelos en el frontend.
- [x] Configuración pública de Supabase y comprobación de conexión.
- [x] Formularios de acceso y registro preparados con Supabase Auth.
- [ ] Pruebas de usabilidad en Android y escritorio.

## Fase 2 · Cuentas y seguridad

- [x] Aplicar migración `0001_core_schema.sql` y crear tablas públicas con RLS.
- [x] Crear el bucket privado `user-files` y sus políticas por propietario.
- [x] Activar RLS en `private.account_directory` con lectura limitada al servidor.
- [ ] Configurar CAPTCHA Turnstile en Supabase y añadir Site Key al frontend.
- [ ] Probar registro, confirmación de correo, inicio de sesión y recuperación.
- [ ] Implementar inicio de sesión por número de usuario.
- [ ] Revisar y restringir la función preexistente `public.rls_auto_enable()`.

## Fase 3 · Multi-IA

- [x] Crear catálogo de modelos y asignar IDs verificados.
- [x] Preparar el código fuente de `ai-gateway`.
- [ ] Configurar `GEMINI_API_KEY` y `GROQ_API_KEY` en Supabase.
- [ ] Desplegar y probar `ai-gateway`.
- [ ] Añadir cuotas, rate limiting, límites de contexto y telemetría segura.
- [ ] Activar el selector real de modelos en el chat.

## Fase 4 · Memoria, archivos y Skills

- [x] Crear tablas y políticas RLS para memoria, archivos y Skills.
- [x] Crear plantilla reutilizable `skills/templates/SKILL.md`.
- [x] Implementar importación y guardado de Skills personales en Supabase.
- [x] Crear manifiesto `skills/catalog.json` con cuatro Skills integradas.
- [x] Preparar Edge Function `skills-catalog-sync` y workflow de sincronización GitHub → Supabase.
- [ ] Configurar secretos de sincronización y desplegar `skills-catalog-sync`.
- [ ] Probar la sincronización y el catálogo compartido en la web.
- [ ] Implementar carga/descarga real de archivos y memoria consultable.

## Fase 5 · Calidad y publicación

- [x] Crear workflow GitHub Pages que publica solo `index.html` y `assets/`.
- [ ] Activar GitHub Pages en Settings → Pages.
- [ ] Verificar el primer despliegue y la URL pública.
- [ ] Completar pruebas de seguridad, RLS, almacenamiento y proveedores.
- [ ] Optimización móvil, accesibilidad y rendimiento.
- [ ] Revisar costos, cuotas y límites de los planes.

## Reglas de avance

El código fuente en GitHub no implica que una función esté desplegada o que una integración esté activa. Solo se marcará como publicado o conectado cuando la plataforma correspondiente confirme el resultado.
