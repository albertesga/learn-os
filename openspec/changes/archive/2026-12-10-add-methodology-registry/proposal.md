## Why
La Fase 3 da a LEARN OS su base científica: cada dominio necesita métodos de aprendizaje propios (no los mismos ejercicios para inglés que para humor) sobre un núcleo común, y cada método debe mostrar con qué evidencia cuenta, para qué población y con qué límites. Sin un registro de metodologías descubrible, la UI tendría que codificar condiciones por dominio y no se podrían añadir dominios sin tocar código.

## What Changes
- **Núcleo común de aprendizaje** como datos: componentes (objetivo, material, práctica, recuperación, feedback, aplicación, programa de repaso, evaluación, registro de progreso) y técnicas compartidas (espaciado, recuperación, elaboración, autoexplicación, generación de ejemplos, intercalado, repetición de tareas, feedback correctivo), cada una con fuerza de evidencia y referencias.
- **Cuatro motores de aprendizaje** (Inglés, Historia, Retórica, Humor) y un **motor genérico** que usa cualquier dominio personalizado. Cada motor expone: tipos de contenido, métodos de práctica, plantillas de sesión, métodos de evaluación, compatibilidad con repaso, referencias, fuerza de evidencia, limitaciones de población y notas de implementación.
- **Dimensiones de capacidad** por dominio (p. ej. Inglés: conocimiento receptivo, productivo, producción escrita, oral, pronunciación/inteligibilidad, comprensión oral), registradas por separado y sin puntuación global.
- **Registro de referencias** bibliográficas con estado de verificación (verificada / solo metadatos / no verificada), población y notas. Los métodos sin respaldo lo dicen explícitamente.
- **Clasificación de evidencia**: fuerte, moderada, limitada/emergente, heurística práctica, función experimental.
- Tipos de tarjeta nuevos: Retórica (afirmación, evidencia, garantía, contraargumento) y Historia (periodo); el tipo "Argumento" gana los campos de Toulmin.
- UI "Métodos": explorador del registro por dominio, generado solo a partir de los datos.

Fuera de alcance: ejecución de ejercicios, intentos y registro por capacidad (cambio `add-learning-engine-practice`); programador automático de repasos y analítica (fases posteriores); grabación de audio. Sin IA.

## Capabilities
### New Capabilities
- `methodology-registry`: núcleo común, motores por dominio, métodos, plantillas, evaluaciones, dimensiones, referencias y fuerza de evidencia.

### Modified Capabilities
- `knowledge-cards`: tipos de tarjeta adicionales de Retórica e Historia y campos Toulmin en "Argumento".

## Impact
Migraciones 0008 (esquema del registro) y 0009 (semillas), `src-tauri/src/domain/methodology.rs`, `src-tauri/src/db/methodology.rs`, comandos IPC de lectura, `src/lib/ipc/methodology.ts`, feature `src/features/methods/`, registro de fuentes `learning-science/references/sources.md`.

## Sensibilidad
- Datos/esquema: sí — tablas nuevas del registro de metodologías y referencias.
- Migraciones: sí — 0008 (esquema) y 0009 (semillas y tipos de tarjeta nuevos).
- Permisos/capabilities: no — solo comandos propios de lectura, sin plugins ni permisos.
- Seguridad (CSP, updater, secretos, privacidad): no — datos locales; los enlaces DOI se muestran como texto, no se cargan.
