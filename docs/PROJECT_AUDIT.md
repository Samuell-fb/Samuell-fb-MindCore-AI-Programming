# Auditoría de estado de MindCore AI Programming

Fecha de inspección: 22 de diciembre de 2026  
Repositorio: [Samuell-fb/Samuell-fb-MindCore-AI-Programming](https://github.com/Samuell-fb/Samuell-fb-MindCore-AI-Programming)  
Rama de producción inspeccionada: `main`  
Rama de continuación: `feature/chat-history-persistence`

## Resumen ejecutivo

La base del producto ya existe: HTML5/CSS/JavaScript, Supabase Auth, PostgreSQL con RLS, Storage privado, Turnstile en la interfaz, catálogo multimodelo, Skills, complementos y una Edge Function de IA con Gemini, Groq y OpenRouter.

Claude avanzó especialmente en la interfaz de chat, adaptación móvil, vistas previas, extracción de documentos, subida de adjuntos y selección de modelos. Sin embargo, la mayor limitación funcional encontrada era que el historial de chat y sus mensajes permanecían en memoria del navegador. Esta rama implementa la persistencia y restauración del chat, pendiente de revisión, migración y despliegue.

## Estado por función

| Función | Estado observado en `main` | Evidencia / componentes | Pendiente |
|---|---|---|---|
| Landing y workspace | Parcial / UI existente | `index.html`, `assets/css/styles.css` | Revisión visual y pruebas responsive reales. |
| Supabase Auth | Implementado en código; E2E no verificado | `assets/js/app.js`, Edge Function `login-by-number` | Probar registro, confirmación, CAPTCHA, login por número, recuperación y logout. |
| Número de cuenta | Implementado en esquema y frontend | `profiles.user_number`, `login-by-number` | Pruebas de no enumeración y cuentas separadas. |
| Turnstile | Integración de frontend existente | `assets/js/app.js`, `assets/js/config.js` | Verificar host autorizado y protección real de Auth en producción. |
| Chat multimodelo | Parcial, con llamadas reales condicionadas a secrets/cuotas | `assets/js/chat-experience.js`, `assets/js/models.js`, `ai-gateway` | Verificar cada ID/modelo y probar claves, cuotas, streaming y fallbacks. |
| Historial de conversaciones | No persistente en `main`; implementación propuesta en esta rama | Tablas `conversations` y `messages`; nuevo código en `feature/chat-history-persistence` | Revisar PR, aplicar migración, desplegar gateway y ejecutar E2E. |
| Subida de adjuntos | Flujo de carga privada presente en el código de chat | `chat-experience.js`, bucket `user-files`, tabla `user_files` | E2E de varios tipos y tamaños; restauración persistente incluida en esta rama. |
| Lectura de adjuntos | Parcial, limitada por formato y proveedor | Extractores PDF, ZIP, Office y texto; gateway multimodal | Validar cada formato/modelo, límites y manejo de contenido no confiable. |
| Archivos generados por IA | No implementado como artefactos binarios completos | Gateway devuelve texto, no un pipeline general de archivos | Crear binarios reales, guardar metadata y entregar URL de descarga. |
| Memoria de usuario | Tabla existente; UI principalmente conceptual | `public.memories`, vista `memory` en `index.html` | CRUD conectado, controles de revisión/borrado y pruebas de aislamiento. |
| Skills | Parcialmente implementado | `public.skills`, cuatro registros integrados y biblioteca personal | ZIP completo, versionado, pruebas y activación contextual verificable. |
| Complementos | Catálogo y metadata implementados | `public.plugins`, vista y migración | Adaptadores reales con OAuth/secretos protegidos y permisos mínimos. |
| DeepSeek mediante Hugging Face | No implementado | DeepSeek aún aparece en el catálogo/gateway de OpenRouter | Verificar model card, Inference Provider real, licencia, cuota y API antes de habilitar. |
| 3D Studio | No implementado | No se encontró módulo funcional en el frontend | Integrar un Space real, tareas asíncronas, visor y descarga de modelos. |
| AI Agents / orquestación | No implementado como motor autónomo | No se encontró runner persistente de tareas | Diseñar orquestador, tools seguras, colas, estados, límites y confirmaciones. |
| Code Studio / sandbox | No implementado como entorno seguro de ejecución | No hay sandbox real comprobado | Primero editor y preview aislados; terminal solo con sandbox separado. |
| Administración y analíticas | No verificado / no implementado como operación completa | No se encontró dashboard operacional verificable | Cuotas, uso, revisión, auditoría y controles de owner. |

## Componentes de infraestructura verificados

### GitHub
- Repositorio y rama principal: `Samuell-fb/Samuell-fb-MindCore-AI-Programming`, `main`.
- La rama `ChatGPT` se encontró 152 commits detrás de `main` y sin commits propios por delante en la comparación realizada. No se utilizó como base.
- La rama de trabajo de esta continuación parte del último `main` inspeccionado y contiene el PR #1.

### Supabase
- Proyecto: `bgbbabwgmkkzpepymihe`.
- Estado de proyecto observado: `ACTIVE_HEALTHY`.
- PostgreSQL 17.
- Tablas públicas inspeccionadas: `profiles`, `conversations`, `messages`, `memories`, `user_files`, `skills`, `plugins`.
- RLS aparece habilitado en las tablas inspeccionadas.
- Bucket `user-files`: políticas de Storage limitadas al prefijo de UUID del usuario.
- Edge Functions activas: `login-by-number`, `skills-catalog-sync`, `ai-gateway`.

### Cloudflare
- El Worker de producción `mincoreaistudio` está desplegado y su URL workers.dev está habilitada.
- No se cambió ni se desplegó el Worker en esta continuación.

## Advertencias de seguridad encontradas

1. Supabase Security Advisor reporta que `public.rls_auto_enable()` es una función `SECURITY DEFINER` ejecutable por roles `anon` y `authenticated`. No se modificó. Debe revisarse su propósito y definirse una migración para restringir `EXECUTE` o mover/reemplazar la función de forma segura.
2. Supabase reporta que la protección contra contraseñas filtradas está desactivada. Debe habilitarse en Auth y probarse con el flujo de cuentas.
3. El archivo HTML adicional entregado en esta conversación contiene una API key de OpenRouter incrustada en el JavaScript. Debe considerarse comprometida y revocarse/rotarse en el panel del proveedor. No se incorporó al repositorio.
4. Ninguna secret key de Supabase, proveedor de IA o Hugging Face debe estar en el navegador o en GitHub. El gateway debe usar los secretos únicamente en servidor.

## Cambios de persistencia preparados en esta rama

La rama `feature/chat-history-persistence` propone:
- Lista de chats persistentes en la barra lateral.
- Insert de conversación y mensajes del usuario con sesión autenticada.
- Validación de propiedad de conversación dentro de `ai-gateway`.
- Persistencia del mensaje del asistente desde el servidor con clave privilegiada.
- Columnas `conversation_id`, `message_id`, `extracted_text` en `user_files`.
- Restauración de chats y enlaces firmados de adjuntos privados.
- Limpieza del estado temporal cuando cambia la cuenta.

**Estado de esta propuesta:** código y migración guardados en rama y PR #1 abierto como borrador. La migración no se aplicó al proyecto de producción, la función no se desplegó y el Worker no se publicó desde esta rama.

## Pruebas realizadas y no realizadas

Realizado:
- Lectura del README, frontend principal, estilos, catálogo de modelos, chat-experience y gateway.
- Inspección de metadata de tablas, columnas, migraciones registradas, Edge Functions y políticas RLS de Supabase.
- Inspección del estado del Worker de Cloudflare.
- Comparación de ramas y revisión de los cambios propuestos mediante patches del PR.

No realizado:
- No se creó una cuenta de prueba ni se inició sesión en el sitio.
- No se ejecutaron solicitudes reales a los proveedores de IA.
- No se probó el CAPTCHA en el navegador.
- No se probó carga, restauración y descarga E2E de adjuntos.
- No se aplicó la migración de esta rama.
- No se redeployó `ai-gateway` ni el Worker.
- No se ejecutaron pruebas automatizadas; la consulta de GitHub Actions no devolvió ejecuciones asociadas al commit comprobado.

## Siguiente orden recomendado

1. Revisar PR #1 y la migración SQL.
2. Confirmar el secreto de servicio requerido por `ai-gateway`, sin mostrar su valor.
3. Aplicar migración después de revisión y respaldo.
4. Desplegar la nueva versión de `ai-gateway`.
5. Probar con dos cuentas distintas: crear chat, enviar mensaje, adjuntar archivo, recargar, abrir desde sidebar y verificar que la segunda cuenta no pueda acceder.
6. Continuar con la memoria persistente y la generación de archivos reales.
7. Después abordar Hugging Face y 3D Studio; no mostrar modelos o Spaces como disponibles hasta probar la API vigente.
