# daily-plan Specification

## Purpose

Plan diario determinista (sin IA) que reparte el tiempo de hoy entre repaso, material nuevo y práctica de habilidades dentro del presupuesto diario y semanal, con motivos visibles por bloque, días de descanso, plan ligero y sin acumular atrasos.

## Requirements

### Requirement: Deterministic daily plan
El sistema SHALL generar para una fecha un plan propuesto como función determinista de los datos locales (misma entrada → mismo plan), sin IA. Entradas: día de estudio o descanso, tiempo disponible, presupuesto diario y semanal gastado, repasos vencidos y próximos, metas activas (prioridad y fecha límite), prioridad y minutos semanales por dominio, formato preferido, tarjetas nuevas y prácticas de habilidades pendientes.

#### Scenario: Determinismo
- **WHEN** se genera el plan dos veces con los mismos datos
- **THEN** ambos planes son idénticos, incluido el orden de los bloques

### Requirement: Mixed plan
Un plan con tiempo suficiente SHALL combinar bloques de repaso, de material nuevo y de práctica de una habilidad. El bloque de repaso SHALL NOT superar el porcentaje de repaso configurado (`review_share_pct`) del tiempo del día ni el tiempo estimado de los repasos pendientes; el tiempo no usado por repaso SHALL repartirse entre nuevo y práctica. Si no hay material nuevo ni práctica pendientes, el plan SHALL decirlo en lugar de rellenar con repasos.

#### Scenario: Muchos repasos
- **WHEN** hay 300 repasos vencidos, 40 min disponibles y `review_share_pct = 40`
- **THEN** el bloque de repaso es de 16 min como máximo y el resto se reparte entre material nuevo y práctica

#### Scenario: Sin nada nuevo ni de práctica
- **WHEN** solo hay repasos pendientes y no hay tarjetas nuevas ni habilidades por practicar
- **THEN** el plan contiene solo el bloque de repaso (limitado por su tope) y un aviso de que no hay más material

### Requirement: Respect time budget
El tiempo total del plan SHALL ser ≤ min(presupuesto diario, tiempo disponible hoy en el perfil) − tiempo ya dedicado hoy, y ≤ presupuesto semanal restante. Cada bloque SHALL durar ≤ la duración máxima de sesión y ≥ 5 min; si un bloque supera el máximo se divide. El número de tarjetas nuevas SHALL ser ≤ `max_new_concepts` y los repasos ≤ los límites del motor de repaso.

#### Scenario: Presupuesto semanal casi agotado
- **WHEN** quedan 20 min del presupuesto semanal y el diario es 60
- **THEN** el plan suma como máximo 20 min y lo explica

#### Scenario: Ya estudió hoy
- **WHEN** el usuario completó 40 de 60 min hoy
- **THEN** el plan propone como máximo los 20 restantes

### Requirement: Rest days
En un día no de estudio o de descanso puntual el plan SHALL estar vacío con el mensaje "Hoy es día de descanso". El usuario SHALL poder pedir un plan ligero igualmente (mitad del presupuesto diario, convención), que se marca como fuera de lo habitual sin penalización.

#### Scenario: Domingo de descanso
- **WHEN** el perfil marca domingo como no estudio
- **THEN** el plan de domingo está vacío y ofrece "Planificar algo ligero"

### Requirement: Domain priorities and formats
El reparto entre dominios SHALL ponderar la prioridad del dominio, los minutos semanales pendientes, la prioridad y la fecha límite de las metas activas. Cada bloque SHALL usar el formato preferido del dominio (Focus, vídeo, Walk & Talk) cuando esté disponible; si no (p. ej. Walk & Talk aún no lanzable o sin fuente de vídeo), SHALL usar Focus y explicarlo.

#### Scenario: Formato no disponible
- **WHEN** el dominio prefiere Walk & Talk y ese tipo no es lanzable
- **THEN** el bloque usa Focus con la nota "Walk & Talk no está disponible todavía"

### Requirement: No punishment or backlog
El plan de hoy SHALL calcularse solo con el estado actual; las entradas no hechas de días anteriores SHALL NOT sumarse al plan ni al tiempo requerido. Los repasos vencidos SHALL tratarse con los límites diarios del motor de repaso, sin ampliarlos por los días perdidos. El plan SHALL NOT mostrar rachas, días fallados ni puntuaciones.

#### Scenario: Una semana sin estudiar
- **WHEN** el usuario vuelve tras 7 días sin estudiar con 500 repasos vencidos
- **THEN** el plan respeta su presupuesto y límites de hoy y no multiplica el tiempo requerido

### Requirement: Explained blocks
Cada bloque SHALL incluir una lista de motivos con las reglas aplicadas y los datos concretos (p. ej. "14 repasos vencidos de Inglés"; "meta 'Explicar 20 acontecimientos' con fecha en 3 semanas"). La interfaz SHALL mostrarlos sin esfuerzo (visibles o desplegables, sin hover obligatorio).

#### Scenario: Ver el porqué
- **WHEN** el usuario abre un bloque del plan
- **THEN** ve las reglas y datos que lo originaron

### Requirement: Accept and adjust
El usuario SHALL poder aceptar el plan entero o bloques sueltos (crea entradas de calendario con origen `plan`), cambiar duración, dominio o formato de un bloque antes de aceptar, o ignorarlo. Aceptar SHALL NOT iniciar sesiones.

#### Scenario: Aceptar un bloque
- **WHEN** el usuario acepta el bloque de práctica de 15 min
- **THEN** aparece como entrada planificada de hoy en el calendario, con su vínculo a la habilidad

### Requirement: Starter path in the daily plan
Cuando un dominio tiene tarjetas de la ruta de inicio sin evidencia, el bloque de material nuevo de ese dominio SHALL titularse "Ruta de inicio · <módulo>" e incluir el motivo `starter_path` con el módulo y las tarjetas pendientes. El reparto de minutos SHALL NOT cambiar por esta regla.

#### Scenario: Módulo en curso
- **WHEN** Inglés tiene 6 tarjetas sin evidencia del módulo "Verbos base"
- **THEN** el bloque nuevo de Inglés se titula "Ruta de inicio · Verbos base", se puede aceptar en el calendario como cualquier bloque, su sesión Focus de dominio empieza por las tarjetas de la ruta y explica "6 tarjetas pendientes del módulo 2 de la ruta"

### Requirement: Next starter module note
Si un dominio no tiene material nuevo y le quedan módulos de la ruta sin importar, el plan SHALL añadir una nota con el siguiente módulo y SHALL NOT importar nada por sí mismo. La propuesta de Hoy SHALL indicar que al empezar se añadirán las tarjetas de ese módulo, y solo SHALL añadirlas cuando el usuario pulse "Empezar sesión" o entre en el tema.

#### Scenario: Nada nuevo y módulos por importar
- **WHEN** Historia no tiene tarjetas nuevas, su módulo 3 está sin importar y el usuario abre Hoy
- **THEN** la propuesta nombra el módulo 3 y avisa de que se añadirán sus tarjetas, y la biblioteca no cambia hasta que pulsa "Empezar sesión"

### Requirement: Today suggests one session
Hoy SHALL mostrar una única propuesta principal derivada del primer bloque pendiente del plan diario, con su dominio, tema, número de tarjetas nuevas y repasos, y el motivo en una línea. El plan por bloques SHALL seguir disponible en "Ver plan completo", sin cambios en sus reglas.

#### Scenario: Propuesta con motivo
- **WHEN** el plan da prioridad a Inglés con 6 repasos y 4 tarjetas nuevas
- **THEN** Hoy muestra "Hoy toca inglés", "4 expresiones nuevas y 6 repasos" y el motivo

#### Scenario: Día de descanso
- **WHEN** hoy es día de descanso en el perfil
- **THEN** Hoy lo dice y ofrece "Hacer una sesión corta" sin destacarla como pendiente
