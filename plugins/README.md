# Complementos

Un complemento es una integración con un servicio externo. No es una Skill ni un modelo de IA.

## Estado
La vista Complementos está conectada a la tabla `public.plugins` de Supabase. La migración `0003_plugin_catalog.sql` ya fue aplicada. La tabla tiene RLS activado y solo las cuentas autenticadas tienen permisos de acceso.

Los complementos personalizados se guardan como privados y pendientes de revisión.

## Seguridad
Los registros personalizados se crearán como privados y pendientes de revisión. La tabla no almacena credenciales OAuth, API keys, contraseñas ni tokens. Un complemento no ejecuta scripts subidos por el usuario.

Para habilitar una integración real se necesita un adaptador del servidor, permisos mínimos, secretos protegidos y una prueba de conexión. La aprobación pública debe ser una acción administrativa separada.
