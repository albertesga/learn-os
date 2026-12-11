# learning-calendar Specification

## Purpose

Calendario de día, semana y mes que reúne sesiones Focus, de vídeo, Walk & Talk y de práctica, repasos programados, metas y actividades aplazadas; el tipo de sesión es un dato y reprogramar no penaliza.

## Requirements

### Requirement: Calendar views
La app SHALL ofrecer vistas Día, Semana y Mes del calendario de aprendizaje, con navegación a fecha anterior/siguiente y a "hoy". Las fechas y horas se muestran en zona local y se guardan en UTC (fechas de día como fecha local `YYYY-MM-DD`).

#### Scenario: Cambiar de vista
- **WHEN** el usuario cambia de Semana a Mes
- **THEN** ve el mes que contiene la fecha seleccionada con el número de actividades de cada día

### Requirement: All activity types shown
El calendario SHALL mostrar: sesiones Focus, sesiones de vídeo, sesiones Walk & Talk, repasos programados, actividades de práctica, metas con fecha límite y actividades aplazadas. Cada elemento SHALL indicar su tipo, dominio, duración si aplica y si es planificado, realizado o derivado, y SHALL enlazar a su pantalla cuando exista. Las sesiones completadas SHALL leerse de sus tablas (Focus, vídeo) sin duplicarse como entradas.

#### Scenario: Día mixto
- **WHEN** hay una sesión Focus completada, un vídeo planificado, 14 repasos vencen ese día y una meta con fecha límite
- **THEN** el Día muestra los cuatro elementos con su tipo y estado, y los repasos como un solo elemento con su recuento

#### Scenario: Walk & Talk planificado
- **WHEN** el usuario planifica una sesión Walk & Talk
- **THEN** aparece en el calendario con su tipo; mientras la función no esté disponible no ofrece "Iniciar" y lo indica

### Requirement: Session type as data
Los tipos de entrada SHALL definirse en un registro (`calendar_entry_kind`) con clave, etiqueta, si es lanzable y a qué pantalla lleva. Añadir un tipo SHALL NOT exigir cambiar el esquema de las entradas.

#### Scenario: Tipo nuevo
- **WHEN** se inserta un tipo `audio_review` en el registro
- **THEN** el usuario puede planificar entradas de ese tipo sin cambios de esquema

### Requirement: Planned entries
El usuario SHALL poder crear entradas planificadas con tipo, dominio, fecha, hora opcional, duración (5–240 min), título y vínculo opcional (meta, tarjeta, fuente o plan de habilidad). Podrá moverlas, marcarlas hechas, omitidas o aplazadas y editar su título/notas. Cada cambio SHALL añadir un evento inmutable. La duración SHALL respetar la duración máxima de sesión configurada.

#### Scenario: Superar la duración máxima
- **WHEN** la duración máxima es 45 min y el usuario planifica 60 min
- **THEN** el sistema lo rechaza indicando el máximo y ofreciendo dividirlo

#### Scenario: Iniciar desde el calendario
- **WHEN** el usuario pulsa Iniciar en una entrada Focus de hoy
- **THEN** se abre la configuración de Focus con dominio, duración y tarjeta/tema de la entrada ya rellenos

### Requirement: Time management settings
El usuario SHALL poder configurar: presupuesto diario y semanal (los del perfil), duración máxima de sesión (5–240, por defecto 45 min, convención), minutos semanales por dominio (los del perfil), días de estudio y descanso semanales (los del perfil) y días de descanso puntuales con motivo opcional. Los ajustes del perfil SHALL seguir siendo la fuente de verdad (sin duplicarlos) y SHALL poder editarse desde el calendario.

#### Scenario: Día de descanso puntual
- **WHEN** el usuario marca el 25 de diciembre como descanso
- **THEN** ese día no recibe plan propuesto ni cuenta como día de estudio, y las entradas planificadas ahí se muestran con aviso

### Requirement: Rescheduling without punishment
Una entrada planificada de un día anterior sin hacer SHALL mostrarse como "no realizada" en lenguaje neutral y SHALL NOT trasladarse automáticamente ni sumarse al día actual. El usuario SHALL poder reprogramarla (al siguiente día de estudio con tiempo o a una fecha elegida) o descartarla. El sistema SHALL NOT mostrar contadores de días fallados, rachas rotas ni backlog acumulado.

#### Scenario: Faltar un día
- **WHEN** el usuario no hizo ninguna de las 3 entradas de ayer
- **THEN** hoy no tiene más entradas que las planificadas para hoy; ayer muestra "no realizada" con Reprogramar y Descartar, sin avisos de retraso

#### Scenario: Reprogramar al siguiente día de estudio
- **WHEN** el usuario reprograma una entrada y mañana es día de descanso
- **THEN** se propone el siguiente día de estudio con tiempo libre suficiente según el presupuesto

#### Scenario: Historial
- **WHEN** una entrada se mueve dos veces
- **THEN** su historial muestra ambas fechas anteriores

### Requirement: Deferred activities
El calendario SHALL mostrar como aplazadas las entradas con estado aplazado, los repasos aplazados por el motor de repaso (Fase 8) y las capturas pospuestas de la bandeja, con su nueva fecha. Aplazar SHALL requerir fecha y ser reversible con un historial.

#### Scenario: Repaso aplazado
- **WHEN** el usuario aplazó un repaso al viernes en la pantalla Repaso
- **THEN** el viernes muestra ese repaso como aplazado desde su fecha original
