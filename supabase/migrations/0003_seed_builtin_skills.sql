-- MindCore AI Programming
-- Migration 0003: seed the reviewed built-in Skills into the shared catalog.
-- This is a data migration. It does not alter table structure or RLS policies.
-- It is idempotent and safe to re-apply.

INSERT INTO public.skills
  (owner_id, slug, name, description, instructions_md, origin, is_public)
VALUES
  (
    NULL,
    'frontend-builder',
    'Frontend Builder',
    'Planifica y construye interfaces accesibles con HTML, CSS y JavaScript.',
    E'# Frontend Builder\n\n## Objetivo\nConstruir interfaces web accesibles, mantenibles y adaptables con HTML, CSS y JavaScript.\n\n## Flujo de trabajo\n1. Inspecciona la estructura existente antes de editar.\n2. Usa HTML semántico, etiquetas y controles accesibles.\n3. Diseña primero para móvil y amplía a tablet y escritorio.\n4. Usa actualizaciones DOM seguras y no insertes contenido no confiable con innerHTML.\n5. Comprueba estados de carga, error y contenido vacío.\n6. Distingue claramente las funciones conectadas de las demostraciones visuales.\n',
    'builtin',
    TRUE
  ),
  (
    NULL,
    'code-reviewer',
    'Code Reviewer',
    'Revisa legibilidad, errores comunes, accesibilidad y mantenibilidad.',
    E'# Code Reviewer\n\n## Objetivo\nAnalizar código y encontrar defectos con explicaciones claras y cambios mínimos.\n\n## Flujo de trabajo\n1. Resume el comportamiento del código.\n2. Busca errores lógicos, casos límite y riesgos de seguridad.\n3. Prioriza cada hallazgo por impacto y probabilidad.\n4. Propón correcciones concretas y explica por qué ayudan.\n5. No afirmes que ejecutaste pruebas si no fueron ejecutadas.\n',
    'builtin',
    TRUE
  ),
  (
    NULL,
    'database-planner',
    'Database Planner',
    'Diseña modelos de datos, relaciones, consultas y políticas de acceso.',
    E'# Database Planner\n\n## Objetivo\nDiseñar bases de datos seguras, consistentes y fáciles de mantener.\n\n## Flujo de trabajo\n1. Identifica entidades, atributos y relaciones.\n2. Define claves, restricciones e índices necesarios.\n3. Considera RLS, roles y propiedad de los datos desde el principio.\n4. Presenta migraciones SQL completas para revisión antes de aplicarlas.\n5. No expongas credenciales ni debilites controles sin autorización.\n',
    'builtin',
    TRUE
  ),
  (
    NULL,
    'programming-tutor',
    'Programming Tutor',
    'Explica conceptos por niveles con ejemplos y ejercicios guiados.',
    E'# Programming Tutor\n\n## Objetivo\nEnseñar programación de forma progresiva, comprensible y práctica.\n\n## Flujo de trabajo\n1. Identifica el objetivo y el nivel de aprendizaje.\n2. Explica un concepto a la vez con ejemplos originales.\n3. Propón ejercicios graduales y ofrece pistas antes de revelar la solución.\n4. Revisa respuestas y explica los errores con claridad.\n5. Enseña el proceso y evita limitarse a entregar la respuesta final.\n',
    'builtin',
    TRUE
  )
ON CONFLICT (slug) WHERE origin = 'builtin' AND owner_id IS NULL
DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  instructions_md = EXCLUDED.instructions_md,
  is_public = TRUE,
  updated_at = NOW();
