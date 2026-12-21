# Arquitectura de MindCore AI Programming

## 1. Principios

1. HTML5 progresivo y responsive, con JavaScript modular y sin dependencia obligatoria de un framework.
2. Supabase como backend gestionado: Auth, PostgreSQL, Storage y Edge Functions.
3. Las claves de los proveedores de IA solo existen en secretos del servidor.
4. Cada dato persistente pertenece a un usuario y se protege con Row Level Security (RLS).
5. Los límites gratuitos se tratan como cuotas variables, nunca como capacidad ilimitada.
6. Las funciones sensibles se implementan y prueban antes de habilitarse en la interfaz.

## 2. Componentes

### Frontend

- index.html: estructura y vistas.
- assets/css/styles.css: sistema visual responsive.
- assets/js/config.js: URL de Supabase y clave publicable.
- assets/js/app.js: navegación, estado de la vista previa, adjuntos locales y comprobación de conexión.

La primera versión no envía mensajes a proveedores, no guarda memoria y no sube archivos. La interfaz lo señala explícitamente.

### Supabase Auth y números de usuario

El diseño propone registro con correo y contraseña, protección CAPTCHA y asignación de un identificador numérico de usuario. El número será un identificador de inicio de sesión cómodo, no una contraseña ni un secreto.

Para permitir inicio de sesión por número sin revelar el correo:
1. Un trigger crea el perfil y asigna el número.
2. Un directorio privado relaciona número, UUID de Auth y correo.
3. Una Edge Function verifica el número y realiza el flujo de autenticación con la contraseña.
4. La respuesta devuelve la sesión, nunca el correo privado del usuario.

El correo se conserva para verificación y recuperación de cuenta. No se debe desactivar la verificación para simular un sistema de números de usuario.

### Base de datos propuesta

La migración inicial contiene:
- public.profiles: perfil y número único.
- private.account_directory: relación privada número/identidad/correo, solo para procesos de servidor.
- public.conversations: conversaciones del usuario.
- public.messages: mensajes ligados a una conversación propiedad del usuario.
- public.memories: recuerdos controlados por el usuario.
- public.user_files: metadatos de archivos privados.
- public.skills: Skills predefinidas y personalizadas.

Todas las tablas expuestas en public llevan RLS y políticas de propiedad. La tabla privada no se expone mediante la API pública.

### Archivos

- Bucket privado: user-files.
- Ruta: UUID del usuario / identificador opaco y nombre saneado.
- Límite inicial propuesto: 20 MB por objeto, ajustable según cuotas del plan.
- Políticas de Storage limitadas a la carpeta del usuario autenticado.
- Descargas mediante URL firmada de duración corta.
- Los archivos no se ejecutan en el servidor. Se conserva el nombre original como metadato; la ruta física usa un identificador opaco.

La expresión "cualquier tipo de archivo" se atenderá permitiendo tipos variados, con límite de tamaño, control de permisos y validaciones. No significa ejecutar archivos arbitrarios ni eliminar controles de seguridad.

### Multi-IA

~~~text
Navegador
   |
   | sesión Supabase + solicitud
   v
Edge Function: ai-gateway
   |
   +--> adaptador Gemini
   +--> adaptador Groq
   +--> adaptador OpenRouter
   |
   v
Respuesta normalizada
~~~

Cada adaptador normaliza mensajes, modelo, límites, errores y uso. El enrutador automático elige un proveedor disponible según configuración, capacidad y límites. La aplicación debe avisar cuando el proveedor está fuera de cuota, y nunca presentar una respuesta de demostración como una respuesta real.

Secretos previstos en Edge Functions: GEMINI_API_KEY, GROQ_API_KEY, OPENROUTER_API_KEY. Se configuran en el almacén de secretos de Supabase, no en Git.

### Memoria

Se separan tres elementos:
- Historial de chat: mensajes que el usuario puede consultar y eliminar.
- Memoria explícita: datos que el usuario decide guardar.
- Contexto de proyecto: archivos y notas ligados a un proyecto.

La recuperación de memoria debe filtrar por auth.uid() y aplicar límites de contexto. La memoria no debe convertirse en un registro oculto e incontrolable.

### Skills

Una Skill es una carpeta con un archivo SKILL.md obligatorio y recursos opcionales:

~~~text
skill-name/
├── SKILL.md
├── scripts/
├── references/
└── assets/
~~~

Se incluirán Skills predefinidas mantenidas por el proyecto y Skills personalizadas propiedad del usuario. Cada Skill activa aporta instrucciones a una solicitud, con límites de tamaño y permisos. Los scripts de usuario no se ejecutarán automáticamente en el servidor.

## 3. Seguridad y abuso

- RLS en todas las tablas expuestas.
- Nunca confiar en user_metadata para decisiones de autorización.
- Verificar la sesión JWT en cada Edge Function protegida.
- Rate limiting por usuario y proveedor.
- CAPTCHA en registro, inicio de sesión y recuperación.
- No aceptar nombres de archivo como rutas directas.
- No incluir claves de proveedor en respuestas o registros.
- Registrar errores sin guardar contraseñas, tokens ni contenido privado innecesario.
- Límites de gasto y cuotas para evitar consumo inesperado.
- No desplegar una función o ejecutar SQL remoto sin revisar el cambio.

## 4. Configuración actual

El proyecto Supabase está activo. La migración `mindcore_core_schema` se aplicó el 21 de diciembre de 2026. Existen seis tablas en `public`, todas con RLS habilitado, además de `private.account_directory`. El bucket `user-files` es privado y tiene cuatro políticas por carpeta de usuario. Todavía no hay Edge Functions ni usuarios de MindCore. RLS está habilitado en `private.account_directory`, con política SELECT limitada al rol `service_role`. El auditor sigue señalando una función preexistente `public.rls_auto_enable()` de tipo SECURITY DEFINER ejecutable por `anon` y `authenticated`; debe revisarse por separado.