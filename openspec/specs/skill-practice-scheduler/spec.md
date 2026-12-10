# skill-practice-scheduler Specification

## Purpose

Programar la práctica de habilidades productivas (hablar, narrar, argumentar, analizar fuentes, humor) y de preguntas de producción por reglas de rendimiento, sin probabilidades de recuerdo FSRS.

## Requirements

### Requirement: Separate scheduler for productive skills
Las habilidades productivas y las preguntas con programador `skill` SHALL programarse con reglas de rendimiento propias y SHALL NOT usar el estado de memoria ni las probabilidades de recuerdo de FSRS.

#### Scenario: Sin probabilidades
- **WHEN** el usuario abre la práctica de Speaking pendiente
- **THEN** ve el motivo (último resultado, días desde la última, objetivo) y ningún porcentaje de recuerdo

### Requirement: Skill catalog as data
El sistema SHALL incluir las habilidades Speaking, Storytelling, Construcción de argumentos, Análisis de fuentes, Generación de humor y Narraciones repetidas, cada una con sus dominios y métodos de práctica de la Fase 3. Añadir habilidades SHALL NOT exigir cambiar el esquema.

#### Scenario: Métodos de argumentos
- **WHEN** el usuario elige Construcción de argumentos en Retórica
- **THEN** puede practicar con construir argumento, contraargumento, steelman o defender la postura contraria

### Requirement: Practice plans
El usuario SHALL poder crear un plan por habilidad y dominio con objetivo actual (texto), frecuencia semanal (1–7), dificultad elegida (1–5) y rúbrica del método. Editar un plan SHALL guardar el cambio en un historial inmutable; pausar un plan SHALL sacarlo de la programación.

#### Scenario: Plan de Speaking
- **WHEN** el usuario crea Speaking en Inglés, 3 veces por semana, dificultad 2, objetivo "contar mi fin de semana 2 minutos sin parar"
- **THEN** el plan aparece en Habilidades con su próxima práctica hoy

### Requirement: Performance-based scheduling
La próxima práctica SHALL calcularse de forma determinista con: intervalo base = 7 / frecuencia días; último rendimiento (fallo ×0,5, parcial ×0,75, acierto ×1, mínimo 1 día); y tiempo desde la última práctica. Un plan sin prácticas SHALL estar pendiente hoy. Los factores son convenciones configurables.

#### Scenario: Fallo adelanta
- **WHEN** un plan de 2 veces por semana (base 3,5 días) tiene su última práctica con resultado fallo
- **THEN** la próxima práctica se programa a 2 días (redondeo hacia arriba de 1,75)

### Requirement: Rubric performance
El rendimiento de una práctica SHALL tomarse del intento de la Fase 3: resultado y proporción de criterios de la rúbrica cumplidos. Cualquier intento de un método del plan (también desde Focus o Walk & Talk) SHALL contar como práctica del plan.

#### Scenario: Intento desde Focus
- **WHEN** el usuario hace "Argumento en un minuto" en una sesión Focus de Retórica
- **THEN** el plan de Speaking de Retórica registra esa práctica y recalcula la próxima

### Requirement: Production prompts scheduling
Las preguntas de producción de las tarjetas SHALL programarse por pregunta con una escalera de intervalos (1, 3, 7, 14, 30 días; convención configurable): acierto sube un peldaño, parcial se queda, fallo baja uno. Se responden con el método de producción de la Fase 3 y su rúbrica.

#### Scenario: Frase oral acertada
- **WHEN** "Úsala en una frase oral original" está en el peldaño de 3 días y el usuario la cumple con acierto
- **THEN** su próxima práctica es a 7 días

### Requirement: Repeated narratives
Un plan de Narraciones repetidas SHALL guardar la narración de referencia (primer intento) y un número objetivo de repeticiones; cada repetición SHALL enlazarse al intento anterior y programarse según la frecuencia del plan. Al alcanzar el objetivo, el plan SHALL proponer una narración nueva.

#### Scenario: Tercera repetición
- **WHEN** el objetivo es 3 repeticiones y el usuario completa la tercera
- **THEN** la narración queda completada con sus tres intentos enlazados y se propone una nueva

### Requirement: Difficulty suggestions
Tras 2 prácticas seguidas con acierto y ≥80 % de la rúbrica, el sistema SHALL sugerir subir la dificultad; tras 2 fallos seguidos, bajarla. SHALL NOT cambiarla sin confirmación del usuario. Los umbrales son convenciones configurables.

#### Scenario: Sugerir subir
- **WHEN** las dos últimas prácticas del plan son aciertos con 4/4 criterios
- **THEN** la app sugiere pasar de dificultad 2 a 3 y espera confirmación

### Requirement: Skill practice load
El usuario SHALL poder fijar un máximo de prácticas de habilidad al día (3 por defecto, convención), aparte de los repasos FSRS. Si hay más pendientes, SHALL priorizar por atraso relativo (días desde la última / intervalo) y aplazar el resto mostrando el motivo.

#### Scenario: Más pendientes que el límite
- **WHEN** hay 5 prácticas pendientes y el límite es 3
- **THEN** se muestran las 3 más atrasadas y 2 como aplazadas "por límite diario"

### Requirement: Practice log immutability
Cada práctica programada SHALL registrar un evento inmutable con plan o pregunta, intento, resultado, proporción de rúbrica, dificultad, fecha, próximo vencimiento y motivo del cálculo.

#### Scenario: Historial de plan
- **WHEN** el usuario abre el historial de su plan de Storytelling
- **THEN** ve cada práctica con fecha, resultado, rúbrica, dificultad y próxima fecha calculada
