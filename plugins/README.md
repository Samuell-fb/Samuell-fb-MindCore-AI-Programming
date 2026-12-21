# Complementos

Un complemento es una integración con un servicio externo. No es una Skill ni un modelo de IA.

## Estado
La vista Complementos está añadida al frontend y permite registrar metadatos de complementos personales. La tabla de Supabase aún no está creada. El borrador SQL está en `supabase/migrations/0003_plugin_catalog.sql`.

Debe revisarse y aprobarse antes de aplicarlo en el proyecto remoto.

## Seguridad
Los registros personalizados se crearán como privados y pendientes de revisión. La tabla no almacena credenciales OAuth, API keys, contraseñas ni tokens. Un complemento no ejecuta scripts subidos por el usuario.

Para habilitar una integración real se necesita un adaptador del servidor, permisos mínimos, secretos protegidos y una prueba de conexión. La aprobación pública debe ser una acción administrativa separada.
