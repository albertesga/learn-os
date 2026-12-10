## Why
La Fase 2 convierte LEARN OS en una biblioteca de conocimiento personal. El activo principal son las **tarjetas de conocimiento** (unidades atómicas: una expresión inglesa, un acontecimiento, una falacia, una técnica de humor, una idea propia…). Sin un modelo estructurado, versionado y con estados basados en evidencia no hay base para repasar, consolidar ni medir progreso en fases posteriores.

## What Changes
- Modelo de tarjeta general (identidad, contenido, aprendizaje, procedencia, aplicación) válido para cualquier dominio.
- **Tipos de tarjeta como datos**: catálogo extensible por dominio con definición de campos propia (JSON). Se siembran los tipos de Inglés (10), Historia (10), Retórica (7), Humor (9) y tipos genéricos (nota, idea, observación personal). El usuario puede crear tipos personalizados con sus propios campos, también para dominios personalizados.
- Fechas históricas aproximadas, inciertas, disputadas y rangos, incluidos años a.C.
- Fuentes reutilizables (libro, vídeo, web, artículo, podcast, curso, conversación, personal…) enlazadas a tarjetas con página, minuto, fragmento aportado por el usuario y notas de fiabilidad.
- Ejemplos, preguntas, tareas de práctica, conceptos relacionados (enlaces entre tarjetas) y etiquetas.
- **Estados de conocimiento basados en evidencia** (capturado → consolidado). Subir de estado exige la evidencia correspondiente registrada; "Consolidado" nunca se alcanza con un clic: exige recuperaciones acertadas registradas en días distintos y una aplicación (las fechas las declara el usuario).
- **Integridad histórica**: cada guardado crea una versión inmutable; fuentes, evidencias, aplicaciones e historial de estados son append-only; las tarjetas se archivan, nunca se borran.
- UI: biblioteca básica (lista y creación), editor con campos dinámicos según el tipo, ficha con historial y registro de evidencias/aplicaciones; navegación Biblioteca / Perfil.

Fuera de alcance (otros cambios de la Fase 2): temas, colecciones, favoritos/recientes en UI y búsqueda FTS5 (`add-knowledge-organization-search`); importación/exportación y detección de duplicados (`add-knowledge-import-export`). Fuera de la Fase 2: programador de repasos (repetición espaciada), sesiones y analítica. Sin IA.

## Capabilities
### New Capabilities
- `knowledge-cards`: tarjetas, tipos de tarjeta extensibles, contenido, procedencia, aplicación, estados con evidencia y versionado.

### Modified Capabilities
(ninguna)

## Impact
Depende de la Fase 1 (`learning_domain`, `domain_option`). Migraciones 0004 (esquema) y 0005 (semillas de tipos), repositorio `src-tauri/src/db/knowledge*.rs`, reglas en `src-tauri/src/domain/knowledge_*.rs`, comandos IPC nuevos, wrappers `src/lib/ipc/knowledge.ts` y feature `src/features/knowledge/`.

## Sensibilidad
- Datos/esquema: sí — nuevas tablas de conocimiento con contenido personal del usuario.
- Migraciones: sí — 0004 (esquema y triggers de inmutabilidad) y 0005 (semillas de tipos de tarjeta).
- Permisos/capabilities: no — solo comandos propios en `generate_handler!`, sin plugins ni permisos nuevos.
- Seguridad (CSP, updater, secretos, privacidad): no — datos solo locales; la app no descarga contenido de URLs de fuentes (solo las guarda como texto).
