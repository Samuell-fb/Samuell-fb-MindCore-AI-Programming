# Progreso de MindCore AI Programming

**Actualizado:** 25 de diciembre de 2026 (hora local Guatemala)  
**Producción:** `main`  
**Rama de trabajo:** `feature/mindcore-next-phase`  
**PR:** [#2](https://github.com/Samuell-fb/Samuell-fb-MindCore-AI-Programming/pull/2)  
**Única URL pública oficial:** https://mincoreaistudio.samugithub.workers.dev/

## Estado de la rama

- Commit de referencia al iniciar esta revisión: `e1eb41ff49bd44d44e5c22998b3b79fe4ffb4417`.
- PR #2 sigue abierto como borrador; no está fusionado.
- GitHub Actions pull_request #180 terminó **SUCCESS**.
- README y documentos de estado se están alineando con el inventario real de Supabase y Cloudflare.

## Módulos

### Mis archivos
- Biblioteca conectada a Storage privado `user-files`.
- Carga, listado por propietario, vistas previas compatibles, descarga por URL firmada y eliminación.
- Límite de Storage observado: 20 MiB por objeto.
- Limpieza compensatoria si falla la inserción de metadata.
- Los objetos internos de Code Studio se excluyen de esta biblioteca.
- **Pendiente:** E2E desde navegador con cuenta A/B y archivos reales.

### Code Studio
- Editor multiparchivo HTML/CSS/JS.
- Crear, importar, editar, seleccionar, guardar, borrar, descargar individual y exportar ZIP.
- Borradores separados por cuenta y sincronización con Storage privado.
- Preview aislado en iframe sandbox con CSP.
- No es terminal ni ejecuta proyectos en un servidor.
- **Pendiente:** prueba de guardado/restauración, ZIP y revisión Android/escritorio.

### Memoria e historial
- Conversaciones, mensajes y recuerdos manuales persisten en Supabase.
- Memoria: alta, edición, pausa/reactivación, búsqueda y borrado.
- Guardas contra respuestas tardías al cambiar de cuenta.
- **Pendiente:** E2E tras recarga/logout/login, sincronización y aislamiento A/B.

### Autenticación y seguridad
- Login por correo o número de cuenta; Turnstile/CAPTCHA integrado.
- Se corrigieron permisos EXECUTE de `public.rls_auto_enable()`; RLS permanece habilitado.
- Se añadió índice `messages.user_id`.
- **CORS:** `login-by-number` v10 ya está desplegada con allowlist de orígenes, sin comodín. Falta ejecutar la prueba HTTP OPTIONS desde navegador real.
- Protección de contraseñas filtradas de Supabase sigue deshabilitada por el plan actual.

### Modelos de IA
- `ai-gateway` v16 reconoce `openrouter/free`, DeepSeek V4.1 Flash-1214, Kimi K3.1 Pro y GLM 5.3 Flash.
- OpenRouter Free Router está seleccionable, pero falta una solicitud real autenticada desde MindCore.
- Los modelos HF figuran en el catálogo/gateway; la inferencia no se considera probada.
- **Requiere manualmente:** `HF_TOKEN` en Supabase. `HF_INFERENCE_ALLOW_PAID=true` solo tras revisar y autorizar costes.

### AI Agents
- Vista de planificación asistida desde el chat.
- Orquestador persistente, ejecución real de herramientas, eventos, aprobaciones, subagentes y sandbox siguen pendientes.

### 3D Studio
- `three-d-gateway` v1 inspecciona esquemas de TRELLIS.2 y Hunyuan3D 2.1.
- Documentación oficial de ambos Spaces describe los flujos y la cola de Gradio.
- La integración aún no inicia generación GPU, no persiste tareas ni guarda GLB/GLTF en Storage.
- Stable Fast 3D sigue deshabilitado hasta verificar su esquema.

## Infraestructura verificada

| Servicio | Estado observado |
|---|---|
| Supabase `ai-gateway` | v15 activa, JWT requerido |
| Supabase `login-by-number` | v10 activa, CORS restringido |
| Supabase `three-d-gateway` | v1 activa, inspección solamente |
| Supabase `skills-catalog-sync` | v8 activa |
| GitHub Actions | pull_request #180 SUCCESS |
| Cloudflare Worker de producción | Último deployment consultado: 23 dic 2026 02:33 UTC |
| Página oficial | No actualizada con el contenido nuevo de la rama |

## Pendientes antes de producción

1. Ejecutar pruebas E2E de Auth, Turnstile, memoria, historial, archivos y Code Studio.
2. Completar aislamiento con dos cuentas reales, incluidos UUID y rutas de Storage.
3. Probar dispositivos Android y escritorio en la URL oficial después de integrar.
4. Probar llamadas reales de OpenRouter y Hugging Face con secretos configurados.
5. Implementar generación 3D real, cola, persistencia, descarga GLB/GLTF y visor.
6. Implementar AI Agents con orquestación real y acciones autorizadas.
7. Actualizar el campo About con el texto preparado, cuando se disponga de un permiso de escritura de metadatos en GitHub.
8. Revisar el PR #2 y actualizar `main` solo después de superar las pruebas de aceptación.

## Acciones manuales del propietario

- Configurar `HF_TOKEN` en Supabase Edge Function Secrets, sin compartir su valor.
- Autorizar cualquier uso de créditos/coste de Hugging Face antes de activar `HF_INFERENCE_ALLOW_PAID=true`.
- Proporcionar dos cuentas de prueba independientes para la matriz A/B; no enviar contraseñas al chat.
- El repositorio permanece público por decisión del propietario. El texto About está preparado en `docs/GITHUB_ABOUT_DESCRIPTION.md`; la conexión actual no tiene permiso para actualizar ese metadato.

No se ha creado ni se utilizará una URL alternativa para presentar MindCore. La única URL pública oficial sigue siendo `https://mincoreaistudio.samugithub.workers.dev/`.


## Corrección de rutas Hugging Face · 25 de diciembre de 2026

- La ficha oficial actual de Inference Providers muestra DeepSeek V4.1 Flash-1214 con DeepInfra, Kimi K3.1 Pro con Together y GLM 5.3 Flash con Fireworks.
- Se corrigieron `assets/js/models.js`, `supabase/functions/ai-gateway/index.ts` y las pruebas para usar `zai-org/GLM-5.3-Flash:fireworks-ai`; la ruta anterior de DeepInfra para GLM no se da por verificada.
- Snapshot de precios consultados por 1M tokens entrada/salida: DeepSeek/DeepInfra US$0.10/0.29, Kimi/Together US$2/10 y GLM/Fireworks US$0.08/0.25. Los precios pueden cambiar.
- Los tres modelos siguen `pending`: no se ejecutó inferencia real porque `HF_TOKEN` no fue configurado/verificado desde esta sesión y cualquier consumo es de pago.
- La protección `HF_INFERENCE_ALLOW_PAID` se mantiene activa en el gateway; la selección automática excluye Hugging Face cuando el permiso está apagado.
- CI que valida esta corrección y los cambios documentales está en la siguiente ejecución de GitHub Actions.


## Rediseño visual y navegación · 25 de diciembre de 2026

- Se añadió una portada pública responsive inspirada en la primera referencia: navegación, hero neural, CTA de registro y secciones de capacidades sin cifras, clientes ni métricas inventadas.
- Se separó el Dashboard del Chat para que cada uno tenga su vista y navegación interna propia.
- Se rehízo el Dashboard con accesos a Code Studio, AI Agents, 3D Studio, Skills y Mis archivos, con estados explícitos para las funciones parciales.
- La navegación móvil ahora incluye Inicio, Chat, Código, Archivos y Perfil.
- Code Studio incorpora un panel de asistencia contextual. La solicitud envía una copia de los archivos al chat y no los modifica automáticamente.
- La portada pública se muestra cuando no hay sesión; después de iniciar sesión o restaurar una sesión se muestra el workspace. El cierre de sesión devuelve a la portada.
- No se modificó el esquema de Supabase, los secretos ni el Worker de producción.
- El repositorio permanece público por decisión del propietario. El texto recomendado de GitHub About está actualizado en `docs/GITHUB_ABOUT_DESCRIPTION.md`, pero la conexión actual no puede escribir los metadatos del repositorio.


## Verificación del rediseño de interfaz · 25 de diciembre de 2026

- Rama `feature/mindcore-next-phase`, HEAD `785fb13c1d6f5180e563d64409a94424a8751aa1`.
- Se añadió la portada pública responsive inspirada en la primera referencia visual, con hero neural, navegación y CTA de registro.
- El área autenticada se reorganizó como Dashboard, Chat, Code Studio, AI Agents, Skills, 3D Studio, Modelos, Mis archivos, Memoria y Complementos.
- Dashboard y Chat son vistas separadas. La navegación móvil prioriza Inicio, Chat, Código, Archivos y Perfil.
- Code Studio incluye un asistente contextual que envía una copia del proyecto al chat; no modifica los archivos del usuario automáticamente.
- Se mantuvieron los flujos Supabase/Auth, el historial, las Skills, la biblioteca privada y el preview aislado.
- Se añadieron guardas estáticas para portada, rutas de navegación, asistente, iframe sandbox, responsive y ausencia de IDs duplicados.
- GitHub Actions push #256 para este HEAD: **SUCCESS**. Sintaxis JavaScript y pruebas estáticas pasaron; tests Deno de artefactos y type checks de las cuatro Edge Functions pasaron.
- No se ha fusionado el PR ni se ha actualizado el Worker oficial. Las pruebas E2E de Auth, sesión A/B y navegación visual desde dispositivos reales siguen pendientes.
- El repositorio permanece público por decisión del propietario.
