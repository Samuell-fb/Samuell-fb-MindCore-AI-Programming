# Despliegue de MindCore

## Única URL oficial

**https://mincoreaistudio.samugithub.workers.dev/**

Worker: `mincoreaistudio`  
Rama de producción: `main`  
Rama permanente de desarrollo: `feature/mindcore-actualizaciones-futuras`

No crear ni comunicar direcciones alternativas para mostrar cambios. La validación pública del producto se realiza siempre en la URL oficial.

## Estado de esta fase · 27 de diciembre de 2026

- La rama permanente se creó desde `main` y no está integrada.
- Las migraciones de Proyectos y tareas/cuota 3D ya se aplicaron en Supabase, incluida la migración que reserva las escrituras de tareas a service_role.
- `login-by-number` v10 está activa; la preflight desde navegador en el dominio oficial llegó a la función y devolvió 401 deliberado sin error CORS.
- `three-d-gateway` v3 está ACTIVE en Supabase con JWT obligatorio; se verificó que el código desplegado coincide byte por byte con la rama.
- El frontend de Fase 3 aún no está publicado al Worker oficial.

## Edge Functions

| Función | Versión activa verificada antes del despliegue de Fase 3 | Estado |
|---|---:|---|
| `ai-gateway` | 16 | Activa |
| `login-by-number` | 10 | Activa; CORS allowlist |
| `three-d-gateway` | 3 | Activa; inspección de Spaces y bloqueo seguro de generación no soportada |
| `skills-catalog-sync` | 8 | Activa |

La v3 de `three-d-gateway` consulta esquemas y bloquea generación si la implementación activa del Space no declara una ruta funcional. Se desplegó tras CI, exige JWT y se comprobó la coincidencia exacta del código.

## Flujo de publicación

1. Revisar los cambios de la rama permanente.
2. Ejecutar GitHub Actions y corregir fallos.
3. Confirmar que `three-d-gateway` v3 sigue ACTIVE y que su rechazo 422 evita gastar cuota.
4. Identificar un Space de confianza cuyo código real tenga generación habilitada antes de implementar otra ruta.
5. No lanzar trabajos GPU hasta que el endpoint del proveedor esté verificado.
6. Probar aislamiento A/B de proyectos, conversaciones, tareas y archivos.
7. Revisar Android y escritorio en la URL oficial después del merge manual.
8. Integrar en `main` solo cuando se cumplan los criterios y el propietario lo decida.
9. Verificar el deployment del Worker oficial, conservando la misma URL.

## Secretos y cuota

- `HF_TOKEN` solo en Supabase Edge Function Secrets.
- La cuota ZeroGPU pertenece a la cuenta asociada al token y se comparte en MindCore.
- El mecanismo de cupo global está preparado, pero no se consumen tareas mientras la generación está bloqueada por el proveedor.
- No guardar claves service-role en el frontend.

## GitHub

El repositorio permanece público por decisión del propietario. La rama `feature/mindcore-actualizaciones-futuras` se conserva como línea permanente de próximas actualizaciones. No integrar cambios en `main` automáticamente.
