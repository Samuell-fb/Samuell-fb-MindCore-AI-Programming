# Despliegue de MindCore

## Única URL oficial

**https://mincoreaistudio.samugithub.workers.dev/**

Worker: `mincoreaistudio`  
Rama de producción: `main`  
Rama permanente de desarrollo: `feature/mindcore-actualizaciones-futuras`

No crear ni comunicar direcciones alternativas para mostrar cambios. La validación pública del producto se realiza siempre en la URL oficial.

## Estado de esta fase · 27 de diciembre de 2026

- La rama permanente se creó desde `main` y no está integrada.
- Las migraciones de Proyectos y tareas/cuota 3D ya se aplicaron en Supabase.
- `login-by-number` v10 está activa; la preflight desde navegador en el dominio oficial llegó a la función y devolvió 401 deliberado sin error CORS.
- `three-d-gateway` v2 está ACTIVE en Supabase con JWT obligatorio; se verificó que el código desplegado coincide byte por byte con la rama.
- El frontend de Fase 3 aún no está publicado al Worker oficial.

## Edge Functions

| Función | Versión activa verificada antes del despliegue de Fase 3 | Estado |
|---|---:|---|
| `ai-gateway` | 16 | Activa |
| `login-by-number` | 10 | Activa; CORS allowlist |
| `three-d-gateway` | 2 | Activa; texto a 3D, cola y salida privada GLB/GLTF |
| `skills-catalog-sync` | 8 | Activa |

La v2 de `three-d-gateway` añade texto a 3D con Hunyuan, cola Gradio, tareas persistentes, lock global de cuota y guardado privado GLB/GLTF. Se desplegó tras CI y se comprobó su versión activa y coincidencia exacta del código.

## Flujo de publicación

1. Revisar los cambios de la rama permanente.
2. Ejecutar GitHub Actions y corregir fallos.
3. Confirmar que `three-d-gateway` v2 sigue ACTIVE y validar su inspección/esquema con una sesión real.
4. Confirmar versión activa y probar inspección dinámica.
5. Ejecutar la primera generación GPU real con una sesión autenticada.
6. Probar aislamiento A/B de proyectos, conversaciones, tareas y archivos.
7. Revisar Android y escritorio en la URL oficial después del merge manual.
8. Integrar en `main` solo cuando se cumplan los criterios y el propietario lo decida.
9. Verificar el deployment del Worker oficial, conservando la misma URL.

## Secretos y cuota

- `HF_TOKEN` solo en Supabase Edge Function Secrets.
- La cuota ZeroGPU pertenece a la cuenta asociada al token y se comparte en MindCore.
- El backend limita una tarea simultánea y tres envíos por 24 horas para toda la instalación.
- No guardar claves service-role en el frontend.

## GitHub

El repositorio permanece público por decisión del propietario. La rama `feature/mindcore-actualizaciones-futuras` se conserva como línea permanente de próximas actualizaciones. No integrar cambios en `main` automáticamente.
