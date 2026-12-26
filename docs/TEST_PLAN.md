# Plan de pruebas MindCore

## Validaciones automáticas
El workflow `.github/workflows/quality.yml` valida:
- Sintaxis de JavaScript con Node.js 22.
- Pruebas de regresión estáticas en `tests/mindcore-static-guards.test.mjs`.
- Tests de helpers de artefactos con Deno.
- Tipos de `ai-gateway` y `three-d-gateway`.

Los tests estáticos vigilan:
- separación de los archivos de Code Studio frente a Mis archivos;
- restauración remota como copia canónica del editor;
- iframe sandbox sin `allow-same-origin` y CSP con conexiones bloqueadas;
- filtro de memoria por propietario;
- relación de mensajes y adjuntos con la cuenta autenticada.

Estas comprobaciones no sustituyen pruebas de navegador ni E2E.

## Frontend y Code Studio
- Abrir Preview en Android y escritorio.
- Navegar todas las vistas.
- Crear/editar/importar archivos HTML/CSS/JS.
- Guardar, recargar y confirmar restauración desde Supabase.
- Borrar un archivo en un dispositivo y confirmar que no reaparece desde localStorage viejo en otro.
- Ejecutar Preview sin scripts y confirmar que los scripts no corren.
- Activar scripts explícitamente y confirmar que la CSP bloquea conexiones externas.
- Descargar un archivo individual y ZIP; comparar su contenido.

## Mis archivos
Con una cuenta A:
- Subir PNG, PDF, MP4, MP3, TXT, HTML, ZIP y un tipo binario adicional.
- Verificar owner, bucket, ruta y metadata.
- Previsualizar formatos compatibles; HTML debe mostrarse como texto.
- Descargar con URL firmada y comprobar expiración.
- Eliminar y confirmar que desaparecen objeto y metadata.
- Confirmar que los archivos internos de Code Studio no aparecen como archivos independientes en esta vista.

## Auth, memoria e historial
- Registrar, confirmar correo, iniciar sesión por número/correo, recuperar contraseña y cerrar sesión.
- Completar Turnstile en el hostname de producción y en Preview autorizado.
- Crear conversación, guardar mensajes, recargar y restaurar.
- Crear/editar/pausar/reactivar/borrar recuerdo.
- Confirmar que solo recuerdos activos del propietario entran al contexto del gateway.
- Cerrar sesión y reingresar; confirmar que estado y datos vuelven a cargarse de la cuenta correcta.

## Aislamiento A/B (obligatorio antes de fusionar)
Con dos cuentas reales independientes:
- A crea chat, recuerdo, adjunto y archivo de biblioteca.
- B inicia sesión y no debe ver ninguno de los recursos de A.
- Probar lectura por UUID de fila y acceso directo por ruta de Storage de A; B debe recibir acceso denegado.
- B no debe poder crear URLs firmadas de rutas de A.
- Cambiar de cuenta sin recargar; UI y Blob URLs deben limpiarse.
- Repetir logout/login y recarga.
- Repetir para Code Studio.

No se ha ejecutado esta matriz todavía.

## Modelos
- Probar cada proveedor con una solicitud mínima y clave válida.
- Probar errores 401, 402, 403, 429 y 5xx, timeout y cancelación.
- Confirmar proveedor/modelo real, modalidad, nivel de razonamiento y fallback.
- HF: añadir HF_TOKEN, probar de forma controlada y verificar coste/cuota antes de activar DeepSeek.

## AI Agents y 3D Studio
- AI Agents: cuando exista orquestador, probar crear tarea, eventos, aprobaciones, cancelación, recuperación y diffs.
- 3D: probar una llamada real a Space autenticado, seguir cola, recuperar GLB/GLTF, almacenarlo privado y abrirlo en visor.
- Las vistas actuales no equivalen a estas pruebas; AI Agents y generación 3D siguen pendientes.

## Estado de esta revisión
Realizado: consulta de infraestructura y RLS, corrección/revocación de EXECUTE en `rls_auto_enable()`, prueba temporal de event trigger y agregado de tests estáticos en CI.

Pendiente: CI de los commits nuevos, E2E con cuentas reales, validación visual Android/PC, llamadas reales a proveedores y confirmación de Preview de Cloudflare del último commit.


## Regresiones añadidas · 26 de diciembre de 2026
- La sincronización de Code Studio descarta el caché local si el listado remoto válido está vacío.
- Mis archivos verifica el resultado de inserción de metadata y elimina el objeto recién subido cuando el registro falla.
- Las respuestas atrasadas de biblioteca y memoria se descartan al invalidarse por cambio de cuenta o nueva solicitud.
- Las consultas de historial y apertura de chat descartan resultados de una sesión anterior.
- La subida de adjuntos usa propietario y conversación capturados al empezar, y aborta al cambiar la sesión.
- Login por número no concede CORS universal.
- CI ejecuta deno check para ai-gateway, three-d-gateway, login-by-number y skills-catalog-sync.

Estas son pruebas estáticas/compilación. No equivalen a una prueba de navegador ni demuestran aislamiento entre dos cuentas reales. Para aceptar el PR siguen siendo obligatorias las pruebas A/B indicadas en la sección E2E de este documento.


## Última ejecución automática · 26 de diciembre de 2026

Commit `9dd5fe90e336f2f5fa292d68f8ef8e238448e571`: GitHub Actions push #164 SUCCESS y pull_request #165 SUCCESS. Sintaxis JS y 11 pruebas estáticas pasaron; tests Deno y `deno check` de las cuatro Edge Functions pasaron. Cloudflare Preview build `4f630e72-b580-4418-95fd-e63581db23ac` SUCCESS para el mismo SHA. Aún falta ejecutar los casos manuales/E2E de autenticación, Turnstile, dos usuarios, Storage, memoria, historial, Code Studio y revisión visual en Android y escritorio.
