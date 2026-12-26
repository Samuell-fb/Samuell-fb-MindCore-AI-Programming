# Progreso de MindCore AI Programming

**Actualizado:** 25–26 de diciembre de 2026  
**Producción:** `main`  
**Rama de trabajo:** `feature/mindcore-next-phase`  
**PR:** [#2](https://github.com/Samuell-fb/Samuell-fb-MindCore-AI-Programming/pull/2)

## Estado actual

El trabajo de continuación está en una rama de desarrollo. PR #2 sigue abierto como borrador y todavía no se fusiona ni se publica a producción.

## Cambios completados en la rama

### Mis archivos
- Biblioteca conectada a Supabase Storage privado.
- Carga de archivos de hasta 20 MiB por objeto, según el límite actual del bucket.
- Listado por propietario, preview de formatos compatibles, URL firmada temporal y eliminación de objeto/metadata.
- HTML de biblioteca se presenta como texto y no se ejecuta.
- **Corrección de esta sesión:** los objetos internos bajo `<uuid>/code-studio/` ya no aparecen como archivos normales de la biblioteca.

### Code Studio
- Editor multiparchivo HTML/CSS/JS y otros tipos de texto/código permitidos.
- Creación, importación, edición, selección, eliminación, guardado, descarga individual y ZIP.
- Borradores locales separados por usuario/guest y sincronización con Storage privado.
- Preview con iframe sandbox; scripts desactivados por defecto y CSP que bloquea conexiones externas.
- **Corrección de esta sesión:** cuando existen archivos remotos, Supabase se utiliza como copia canónica y no se mezcla con restos locales obsoletos.
- No es terminal, contenedor ni ejecución de código en servidor.

### Chat, historial y memoria
- Tablas de conversaciones y mensajes disponibles con RLS.
- Chat persiste mensajes del usuario; ai-gateway guarda respuestas de assistant con clave de servidor.
- Adjuntos asociados a conversación y mensaje mediante metadata privada.
- Memoria manual con alta, edición, pausa/reactivación, búsqueda y borrado.
- El gateway consulta recuerdos activos del propietario y los pasa como contexto no confiable.
- No se ha completado el E2E con sesiones reales ni dos cuentas.

### AI Agents
- Vista de planificación asistida desde el chat.
- Orquestador persistente, acciones autónomas, subagentes, terminal y sandbox dedicado siguen pendientes.

### 3D Studio
- `three-d-gateway` v1 exige JWT e inspecciona los esquemas reales de TRELLIS.2 y Hunyuan3D 2.1.
- Solo consulta documentación/esquemas; no inicia trabajos GPU.
- Generación, cola persistente, guardado GLB/GLTF y visor Three.js siguen pendientes.

## Supabase actualizado en esta sesión

- Proyecto activo y saludable: `bgbbabwgmkkzpepymihe`.
- Migración `20261226001710_restrict_rls_auto_enable_execute` aplicada.
- `EXECUTE` revocado a `PUBLIC`, `anon`, `authenticated` y `service_role` para `public.rls_auto_enable()`.
- Event trigger `ensure_rls` se mantuvo activo.
- Prueba temporal confirmó que el trigger sigue habilitando RLS en nuevas tablas; el objeto de prueba se eliminó.
- Security Advisor ya no reporta los dos hallazgos de permisos de esa función.
- Sigue pendiente `auth_leaked_password_protection`: la organización usa plan Free y la documentación oficial indica que esta función requiere Pro o superior.

## GitHub y CI

- Cambios de código y documentación continúan en `feature/mindcore-next-phase`.
- Se añadieron `tests/mindcore-static-guards.test.mjs` y un paso Node.js 22 en `.github/workflows/quality.yml`.
- El CI previo (run 94) había pasado antes de estos cambios. El resultado del CI para el último commit de esta sesión debe comprobarse tras el push.
- La migración de historial se renombró en la rama para usar el timestamp registrado en la base (`20261223010515`).
- Se añadió a la rama el archivo de migración de seguridad aplicado en Supabase.

## Pendiente inmediato

1. Verificar GitHub Actions del último commit y corregir cualquier fallo.
2. Confirmar el nuevo Preview de Cloudflare.
3. Probar en navegador móvil y escritorio.
4. Completar matriz E2E con cuenta A y cuenta B.
5. Verificar restauración de chats, archivos y memoria tras logout/login y reload.
6. Comprobar que usuario B no pueda leer/descargar recursos de A.
7. Revisar manualmente la protección contra contraseñas filtradas y el ajuste de privacidad del repositorio.
8. Actualizar la descripción About desde GitHub; el conector disponible no expone esa operación.
9. Revisar y fusionar PR #2 solo después de la aceptación.

## Después de la fase prioritaria

- AI Agents: orquestador, cola, estados, eventos, herramientas autorizadas, diffs y aprobaciones; sandbox aislado antes de ejecutar código.
- 3D Studio: adapter de generación por Space, seguimiento de cola, persistencia del resultado, visor y descarga.
- Proveedores: verificar credenciales, modelos, modalidad, cuotas y precios reales antes de activar.
