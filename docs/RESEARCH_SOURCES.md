# Fuentes oficiales de referencia técnica

Consultadas para la revisión de persistencia, seguridad y almacenamiento el 22 de diciembre de 2026.

| Área | Fuente oficial | Uso |
|---|---|---|
| RLS | [Supabase: Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security) | Verificar el uso de `auth.uid()`, roles, políticas y privilegios. |
| API keys | [Supabase: API keys](https://supabase.com/docs/guides/getting-started/api-keys) | Mantener claves secretas solo en servidor y comprender `service_role`/BYPASSRLS. |
| Storage | [Supabase: Serving downloads](https://supabase.com/docs/guides/storage/serving/downloads) | Buckets privados y URLs firmadas temporales. |
| Signed URLs | [Supabase JS: createSignedUrl](https://supabase.com/docs/reference/javascript/file-buckets-createsignedurl) | URLs temporales para preview y descarga de objetos privados. |

Estas fuentes sirven para la fase de persistencia. Antes de activar nuevos proveedores, modelos o Spaces, investigar sus APIs vigentes, IDs, licencias, cuotas y precios, y registrar llamadas de prueba reales.
