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


## Revisión correctiva adicional · 26 de diciembre de 2026

### Cambios añadidos a la rama
- Mis archivos: el flujo de carga valida que la metadata se haya insertado y, si el registro falla, intenta borrar el objeto recién cargado para evitar archivos huérfanos.
- Mis archivos: las consultas usan identificadores de solicitud y propietario; las respuestas tardías de una sesión anterior no pueden reemplazar la biblioteca actual. El visor se limpia al cambiar de usuario.
- Code Studio: una lista remota correcta es autoritativa incluso cuando está vacía; se descarta el caché local obsoleto. Los objetos que no se pueden recuperar se informan como sincronización parcial.
- Chat e historial: las consultas de lista y apertura se invalidan al cambiar de usuario. Las cargas de adjuntos, la conversación, los mensajes y los vínculos usan el propietario y conversation ID capturados al comenzar el envío.
- Login por número: CORS ya no usa el comodín; el código de la rama limita los orígenes al dominio principal, el preview estable, previews efímeros de Cloudflare y desarrollo local.
- Supabase: se creó public.messages_user_id_idx para cubrir la FK messages.user_id; el índice se verificó en PostgreSQL.

### Pruebas y límites
- Se ampliaron las pruebas estáticas de regresión y el workflow ahora hace deno check de las cuatro Edge Functions activas.
- Las ejecuciones CI anteriores 132/133 pertenecen al commit anterior; este nuevo conjunto debe volver a ejecutarse antes de aceptar el PR.
- No se han realizado pruebas E2E con dos sesiones reales ni una revisión visual manual en Android/escritorio. No declarar aislamiento A/B aprobado hasta completarlas.
- La actualización de CORS de login-by-number está en GitHub; no se ha desplegado una nueva versión de esa Edge Function en producción en esta fase.


## Resultado de validación de la corrección · 26 de diciembre de 2026

- SHA verificado: `9dd5fe90e336f2f5fa292d68f8ef8e238448e571`.
- GitHub Actions push #164 y pull_request #165: SUCCESS.
- JavaScript syntax y 11 pruebas estáticas: SUCCESS.
- Deno artifact helper tests y `deno check` de ai-gateway, three-d-gateway, login-by-number y skills-catalog-sync: SUCCESS.
- Cloudflare Preview build `4f630e72-b580-4418-95fd-e63581db23ac`: SUCCESS. URLs reportadas en el log: `https://feature-mindcore-next-phase-mincoreaistudio.samugithub.workers.dev` y `https://35d4434f-mincoreaistudio.samugithub.workers.dev`.
- No se ha podido ejecutar una prueba visual desde este entorno. El acceso directo HTTP no estuvo disponible en la herramienta; esto no se interpreta como fallo del Worker.
- Supabase advisor ya no reporta `unindexed_foreign_keys` para `messages.user_id`; quedan 8 avisos informativos de índices no usados (incluye el índice nuevo que aún no ha recibido tráfico) y `auth_leaked_password_protection` deshabilitado por plan Free.
- A/B con sesiones reales, Turnstile, URLs firmadas, carga/descarga en navegador y dispositivos siguen pendientes.


## Aclaración de URL oficial y estado de backend · 26 de diciembre de 2026

La URL oficial del producto es `https://mincoreaistudio.samugithub.workers.dev/`. El dominio es el hostname de producción del Worker `mincoreaistudio`; las URLs con `feature-` o prefijos únicos son únicamente Preview. El Worker oficial mantiene su versión desplegada el 23 de diciembre de 2026, porque `main` todavía no recibió el PR #2.

La Edge Function `login-by-number` sí se desplegó en Supabase a la versión 10 usando el código revisado de `feature/mindcore-next-phase`. Esta versión elimina CORS universal y permite el origen oficial y los previews de MindCore. El despliegue se verificó mediante el inventario de Edge Functions y la lectura de la función activa. La prueba HTTP de preflight no se pudo completar desde este entorno por un fallo de resolución DNS; no se declara esa prueba de red como aprobada.

El Preview más reciente de Cloudflare para el commit `50ad40f2dc5d64c7d7c159c783072d7141c00041` terminó SUCCESS: build `b226eaa6-39b3-462b-94db-0d64bde9ace2`. Esto valida la compilación de Preview, no la actualización de producción.
