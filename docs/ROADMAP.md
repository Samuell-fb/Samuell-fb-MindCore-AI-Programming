# Hoja de ruta

## Fase 1 · Interfaz HTML5 (iniciada)

- [x] Interfaz adaptable para móvil y escritorio.
- [x] Navegación: chat, Skills, archivos, memoria y modelos.
- [x] Diseño de chat, selector multi-modelo y panel de herramientas.
- [x] Vista previa local de adjuntos.
- [x] Configuración pública de Supabase y comprobación de conexión.
- [x] Primer ejemplo de Skill.
- [ ] Pruebas de usabilidad en Android y escritorio.

## Fase 2 · Cuentas y seguridad

- [ ] Revisar y aprobar la migración 0001_core_schema.sql.
- [ ] Aplicar esquema y políticas RLS en Supabase.
- [ ] Configurar verificación por correo y contraseñas.
- [ ] Generar un número único para cada cuenta.
- [ ] Crear Edge Function de inicio de sesión por número.
- [ ] Integrar Cloudflare Turnstile y configurar el secreto CAPTCHA en Auth.
- [ ] Probar recuperación de cuenta, sesiones y límites de acceso.

## Fase 3 · Multi-IA

- [ ] Crear ai-gateway en Supabase Edge Functions.
- [ ] Configurar secretos de Gemini, Groq y OpenRouter.
- [ ] Crear adaptadores por proveedor y normalización de respuestas.
- [ ] Implementar selector de modelo y enrutamiento automático.
- [ ] Añadir cuotas, rate limiting, errores y límites de contexto.
- [ ] Probar que los secretos no aparecen en el navegador ni en logs.

## Fase 4 · Memoria, archivos y Skills

- [ ] Guardar conversaciones y mensajes por usuario.
- [ ] Crear bucket privado user-files.
- [ ] Aplicar políticas para carga, lectura, actualización y eliminación por propietario.
- [ ] Generar URLs firmadas con expiración.
- [ ] Implementar memoria consultable, editable y eliminable por el usuario.
- [ ] Crear/importar Skills con formato SKILL.md.
- [ ] Añadir biblioteca de Skills predefinidas y personalizadas.

## Fase 5 · Calidad y publicación

- [ ] Pruebas de seguridad, RLS y aislamiento entre cuentas.
- [ ] Pruebas de archivos, límites y errores de proveedores.
- [ ] Optimización móvil, accesibilidad y rendimiento.
- [ ] Documentación de instalación y despliegue.
- [ ] Publicación en hosting estático con HTTPS.
- [ ] Verificación final de costos, cuotas y planes gratuitos.

## Reglas de avance

Cada cambio remoto de base de datos o despliegue se revisa antes de ejecutarse. Los elementos marcados como pendientes no se consideran implementados solo porque exista una maqueta visual.