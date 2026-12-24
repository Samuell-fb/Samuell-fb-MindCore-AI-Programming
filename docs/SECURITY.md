# Seguridad y privacidad de MindCore

## Límites de confianza
- El frontend HTML5 es público; nunca debe contener secretos de proveedores ni la secret/service role key de Supabase.
- Supabase Auth autentica usuarios; PostgreSQL RLS y las políticas de Storage aíslan los datos privados.
- Las Edge Functions validan JWT, propiedad de recursos, tamaño, cuota y esquema antes de utilizar claves de servidor.
- Los archivos, texto extraído, prompts de terceros y Skills importadas son contenido no confiable.

## Secretos
Los proveedores usan secretos exclusivamente en Supabase Edge Function Secrets: `GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`, `HF_TOKEN`. Nunca registrar sus valores en GitHub, el frontend, localStorage, logs ni este documento.

El archivo HTML de referencia que se subió a la conversación contenía una clave de OpenRouter en su JavaScript. Debe tratarse como comprometida: revocarla en OpenRouter y no reutilizarla.

## Adjuntos
- El bucket `user-files` debe seguir privado.
- Los objetos deben utilizar una ruta con prefijo de UUID del usuario.
- La Edge Function debe verificar propietario en metadata y Storage antes de leer o firmar un objeto.
- Las URLs firmadas son temporales y no deben guardarse como URL permanente.
- No ejecutar archivos, macros, scripts ni contenido HTML del usuario.
- Vista previa HTML solo dentro de iframe sandbox; no usar `allow-same-origin` junto con scripts.
- El contenido de un documento puede contener prompt injection; tratarlo como datos no confiables.

## Riesgos abiertos identificados en Supabase
1. Security Advisor reportó que `public.rls_auto_enable()` es SECURITY DEFINER ejecutable por `anon` y `authenticated`. Revisar su propósito y restringir privilegios con migración revisable.
2. Security Advisor reportó deshabilitada la protección contra contraseñas filtradas. Revisar y habilitarla en Supabase Auth.
3. Ejecutar pruebas de aislamiento con dos usuarios antes de abrir registros al público.

## Seguridad aún no certificada
No se ha completado una auditoría de penetración, revisión integral de dependencias, E2E de RLS, revisión completa de CORS ni pruebas de carga. Este documento describe la arquitectura y riesgos conocidos, no certifica un estado de seguridad final.

 
## Biblioteca y Code Studio: controles añadidos (23 de diciembre de 2026)

- Mis archivos solo consulta filas user_files cuyo user_id coincide con el usuario actual y bucket_id = user-files.
- Las rutas de almacenamiento deben comenzar con el UUID del propietario.
- La carga no habilita acceso público. La descarga utiliza enlaces firmados de 5 minutos.
- El borrado elimina primero el objeto y después su metadata, validando el propietario en ambas operaciones.
- El HTML que se sube a la biblioteca se presenta como texto; no se inyecta en el DOM como HTML activo.
- El preview PDF usa iframe sandbox sin allow-same-origin; imágenes/audio/vídeo usan Blob URL que se revoca al cerrar el diálogo.
- Code Studio almacena archivos por propietario y no mezcla localStorage de una cuenta con otra.
- El iframe de Code Studio no tiene allow-same-origin. Cuando se permite JavaScript inline, las conexiones externas siguen bloqueadas por CSP.
- No se habilita terminal ni ejecución remota de comandos en este módulo.

Pendiente:
- E2E de aislamiento real entre dos cuentas.
- Verificar expiración de URLs firmadas.
- Confirmar revocación de preview Blob URL al cerrar diálogo y cambio de cuenta.
- Pruebas en Android y escritorio.

 
## Inspección de Spaces 3D
- `three-d-gateway` exige JWT y verifica la sesión del usuario antes de consultar los Spaces.
- Solo permite los IDs conocidos TRELLIS.2 y Hunyuan3D 2.1.
- La clave HF_TOKEN solo se lee en Supabase Edge Function Secrets y viaja en la cabecera server-side `X-HF-Authorization`.
- El navegador nunca recibe ni almacena HF_TOKEN.
- La función publicada solo implementa inspección de esquemas. No inicia trabajos GPU ni consume cuota ZeroGPU.
- No activar generación hasta implementar límites por usuario, cuota, tamaño de archivos, estados persistentes y comprobación de propiedad de los resultados.
