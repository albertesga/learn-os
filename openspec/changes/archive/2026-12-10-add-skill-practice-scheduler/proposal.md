## Why
Hablar, contar historias, argumentar, analizar fuentes o generar humor son habilidades de rendimiento, no recuerdos. FSRS estima probabilidades de recuerdo de ítems declarativos [FSRS]; no hay evidencia verificada de que esas probabilidades sirvan para programar habilidades productivas. La Fase 8 pide un programador propio para ellas.

Tercer cambio de la Fase 8; depende de `add-retrieval-prompts` (preguntas de producción) y `add-review-scheduler` (pantalla Repaso y carga).

## What Changes
- **Catálogo de habilidades** (datos): Speaking, Storytelling, Construcción de argumentos, Análisis de fuentes, Generación de humor y Narraciones repetidas, cada una ligada a métodos de práctica de la Fase 3 y su rúbrica.
- **Planes de práctica** por habilidad y dominio: objetivo actual, frecuencia semanal, dificultad elegida por el usuario (1–5) y rúbrica. Cambios con historial.
- **Programador determinista** que usa: último rendimiento (resultado y % de criterios de la rúbrica), objetivo, frecuencia, dificultad, tiempo desde la última práctica. Sin probabilidades de memoria.
- **Preguntas de producción** de las tarjetas (frase escrita / oral propia) programadas con la misma lógica, por pregunta.
- **Narraciones repetidas**: repetir la misma narración con intervalo y número de repeticiones objetivo, enlazando cada intento al anterior.
- **Sugerencias de dificultad** (nunca cambios automáticos) y explicación de por qué toca cada práctica.
- **Carga**: máximo de prácticas de habilidad al día, aparte de los repasos; lo que no cabe se aplaza con motivo.
- Sección "Habilidades" en la pantalla Repaso.

Fuera de alcance: evaluación automática del habla, grabación (Fase 7), IA.

## Capabilities
### New Capabilities
- `skill-practice-scheduler`: catálogo de habilidades, planes, programación por rendimiento y narraciones repetidas.

### Modified Capabilities
(ninguna)

## Impact
Migración 0023 (`practice_skill` + semilla, `skill_practice_plan`, `skill_plan_history`, `skill_practice_log`, ajustes). `domain/skill_schedule.rs`, `db/skill_practice.rs`, `db/practice.rs` (enlace de intentos), `src/features/review/`. Los intentos de la Fase 7 (Walk & Talk) que crean `practice_attempt` alimentarán los planes sin cambios.

## Sensibilidad
- Datos/esquema: sí — tablas nuevas e historial append-only.
- Migraciones: sí — 0023.
- Permisos/capabilities: no.
- Seguridad (CSP, updater, secretos, privacidad): no.
