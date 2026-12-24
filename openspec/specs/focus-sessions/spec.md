# focus-sessions Specification

## Purpose

Sesiones de estudio Focus sin IA y offline: inicio desde dominio, tema, tarjeta, cola de repaso, objetivo o plan diario; etapas opcionales con actividades de los cuatro motores; pausa/reanudación; tarjetas nuevas durante la sesión; y un registro que separa el tiempo dedicado del aprendizaje demostrado y actualiza el historial.

## Requirements

### Requirement: Session start origins
El usuario SHALL poder iniciar una sesión Focus desde un dominio, un tema (incluye sus subtemas), una tarjeta, la cola de repaso del dominio, un objetivo de aprendizaje escrito o el plan diario recomendado. El origen SHALL determinar el ámbito de tarjetas de la sesión y quedar guardado en el registro. Solo SHALL existir una sesión abierta (activa o en pausa) a la vez.

#### Scenario: Desde un tema
- **WHEN** el usuario inicia una sesión desde el tema "Roma" que tiene el subtema "República tardía"
- **THEN** el ámbito de la sesión incluye las tarjetas de ambos temas y el registro guarda el tema "Roma"

#### Scenario: Desde una tarjeta
- **WHEN** el usuario pulsa "Sesión Focus" en la ficha de "break the ice"
- **THEN** se abre el inicio de sesión con origen tarjeta, dominio Inglés y esa tarjeta como ámbito

#### Scenario: Objetivo sin texto
- **WHEN** elige origen "Objetivo concreto" y deja el objetivo vacío
- **THEN** el sistema rechaza el inicio indicando que falta el objetivo

#### Scenario: Sesión ya abierta
- **WHEN** hay una sesión en pausa y el usuario intenta iniciar otra
- **THEN** el sistema lo rechaza y ofrece reanudar la sesión abierta

### Requirement: Session duration
El usuario SHALL elegir 15, 25, 45 o 60 minutos o una duración personalizada de 5 a 240 minutos enteros. La duración por defecto SHALL ser la de la preferencia Focus del perfil.

#### Scenario: Personalizada
- **WHEN** el usuario elige 35 minutos personalizados
- **THEN** la sesión se planifica con 35 minutos

#### Scenario: Fuera de rango
- **WHEN** el usuario escribe 300 minutos
- **THEN** el sistema lo rechaza indicando el rango de 5 a 240

### Requirement: Optional configurable stages
La sesión SHALL componerse de una o más etapas elegidas por el usuario, en este orden: Calentamiento, Input, Comprensión, Recuperación, Aplicación y Reflexión. Ninguna etapa SHALL ser obligatoria. El usuario SHALL poder ajustar los minutos y el método de cada etapa antes de empezar.

#### Scenario: Sesión de solo recuperación
- **WHEN** el usuario elige solo la etapa Recuperación en una sesión de 15 minutos
- **THEN** la sesión tiene una única etapa de 15 minutos

#### Scenario: Ninguna etapa
- **WHEN** intenta empezar sin etapas
- **THEN** el sistema lo rechaza

### Requirement: Default stage time allocation
Por defecto el sistema SHALL repartir la duración entre las etapas elegidas según pesos por etapa guardados como datos (convención del producto configurable), con al menos 1 minuto por etapa y suma igual a la duración.

#### Scenario: Reparto por defecto
- **WHEN** elige Calentamiento, Recuperación y Reflexión en 25 minutos
- **THEN** los minutos asignados suman 25 y siguen la proporción de los pesos de esas etapas

### Requirement: Domain-specific activities from the learning engines
Las etapas Calentamiento, Comprensión, Recuperación y Aplicación SHALL ofrecer los métodos del motor del dominio y del motor genérico según un mapa etapa→método guardado como datos del registro. Calentamiento y Recuperación SHALL ofrecer solo métodos de recuperación, elección u ordenación. Un dominio personalizado SHALL usar los métodos del motor genérico. Los ejercicios SHALL generarse con el motor de la Fase 3 (deterministas, respuesta oculta hasta el intento, intentos inmutables).

#### Scenario: Inglés
- **WHEN** el usuario configura una sesión de Inglés
- **THEN** Recuperación ofrece recuperación de significado, de forma, recuerdo en contexto y colocaciones, y Aplicación ofrece vocabulario productivo, práctica gramatical, speaking y repetición de tareas

#### Scenario: Historia
- **WHEN** configura una sesión de Historia
- **THEN** Recuperación ofrece recuperación de hechos y reconstrucción cronológica, Comprensión ofrece causa y consecuencia, y Aplicación ofrece análisis de fuentes y explicación histórica

#### Scenario: Retórica y Humor
- **WHEN** configura una sesión de Retórica o de Humor
- **THEN** Retórica ofrece construir un argumento, mapa de argumentos e identificar la falacia, y Humor ofrece registro de observaciones, generación de remates, storytelling en estilos alternativos e incongruencia

#### Scenario: Dominio personalizado
- **WHEN** configura una sesión de "Filosofía"
- **THEN** las etapas ofrecen los métodos del motor genérico (recuperación, autoexplicación, ejemplos, aplicación)

### Requirement: Session-scoped exercises
Los ejercicios de una sesión SHALL elegir sus tarjetas principales dentro del ámbito de la sesión. Los distractores de los ejercicios de elección SHALL seguir tomándose de todas las tarjetas del dominio. Si el ámbito no tiene tarjetas válidas para el método, SHALL indicarse qué falta y permitir saltar la etapa o cambiar de método.

#### Scenario: Ámbito de una tarjeta
- **WHEN** la sesión parte de la tarjeta "make a decision" y la etapa Recuperación usa "Recuerdo en contexto"
- **THEN** el ejercicio usa "make a decision"

#### Scenario: Ámbito insuficiente
- **WHEN** el ámbito es una sola tarjeta de Historia y la etapa usa "Reconstrucción cronológica"
- **THEN** se muestra que hacen falta al menos tres tarjetas con fecha y las opciones de saltar la etapa o cambiar de método

### Requirement: Input stage
La etapa Input SHALL listar las tarjetas del ámbito empezando por las nuevas (sin evidencia de práctica ni de recuperación), limitadas al máximo de conceptos nuevos por sesión del presupuesto del perfil, y permitir abrir cada una y marcarla como estudiada. Marcar como estudiada SHALL NOT crear evidencia de práctica ni de recuperación en la tarjeta.

#### Scenario: Límite de nuevos
- **WHEN** el perfil fija 5 conceptos nuevos y el ámbito tiene 12 tarjetas nuevas
- **THEN** la etapa Input propone 5 tarjetas nuevas

#### Scenario: Estudiar no es recuperar
- **WHEN** el usuario marca una tarjeta como estudiada
- **THEN** queda en el registro de la sesión y la tarjeta no recibe evidencia nueva

### Requirement: Review queue
La cola de repaso de un dominio SHALL ser la cola diaria del motor de repaso filtrada por ese dominio (vencidas y nuevas dentro de los límites de carga). Repasar en Focus SHALL registrar valoraciones Otra vez/Difícil/Bien/Fácil en el historial del motor. Si está vacía, SHALL indicarse y no SHALL poder iniciarse una sesión con ese origen.

#### Scenario: Cola vacía
- **WHEN** ninguna tarjeta de Retórica tiene próximo repaso vencido
- **THEN** el origen "Cola de repaso" aparece deshabilitado con el motivo

#### Scenario: Repaso desde Focus
- **WHEN** el usuario valora "Bien" una pregunta en la etapa de recuperación de una sesión con origen "Cola de repaso"
- **THEN** el repaso queda en el historial del motor y la pregunta recibe su próximo repaso

### Requirement: Recommended daily plan
El sistema SHALL proponer un plan diario determinista sin IA a partir del perfil y del historial: el dominio seleccionado con más minutos semanales pendientes esta semana (empates por ranking de prioridad) y la duración Focus por defecto limitada a los minutos disponibles hoy. El plan SHALL mostrar el motivo de cada elección y SHALL poder editarse antes de empezar. Las reglas SHALL documentarse como convenciones del producto.

#### Scenario: Dominio con más pendiente
- **WHEN** Inglés tiene 120 min semanales con 100 hechos e Historia 90 con 0 hechos
- **THEN** el plan propone Historia y explica que le quedan 90 minutos esta semana

#### Scenario: Sin perfil
- **WHEN** el usuario no ha completado el onboarding
- **THEN** no se propone plan y se indica que falta el perfil

### Requirement: Daily plan stages
El plan diario SHALL incluir Calentamiento solo si hay repasos vencidos, Input solo si hay tarjetas nuevas, y siempre Recuperación, Aplicación y Reflexión.

#### Scenario: Sin repasos vencidos
- **WHEN** el dominio propuesto no tiene repasos vencidos y sí tarjetas nuevas
- **THEN** el plan no incluye Calentamiento e incluye Input

### Requirement: Distraction-free interface
Durante la sesión la interfaz SHALL ocultar la navegación principal y la captura rápida, y mostrar solo: temporizador de sesión (tiempo dedicado y planificado), tiempo de la etapa, actividad actual, progreso por etapas, notas, pausar/reanudar, pasar o saltar etapa y terminar sesión. Al agotarse el tiempo de una etapa o de la sesión SHALL mostrarse un aviso textual discreto, sin sonido, notificación del sistema ni animación, y la etapa SHALL NOT cambiar sola.

#### Scenario: Tiempo de etapa cumplido
- **WHEN** se agotan los minutos de Recuperación
- **THEN** aparece el texto "Tiempo de la etapa cumplido" y la etapa sigue abierta hasta que el usuario la pase

### Requirement: Pause and resume
El usuario SHALL poder pausar y reanudar la sesión. Pausas, reanudaciones y cambios de etapa SHALL guardarse como eventos inmutables, y el tiempo dedicado SHALL calcularse en Rust a partir de ellos excluyendo las pausas. Si la app se cierra con la sesión activa, al volver SHALL quedar en pausa y el tiempo transcurrido sin actividad SHALL limitarse con una regla documentada (convención del producto).

#### Scenario: Pausa
- **WHEN** el usuario trabaja 10 minutos, pausa 5 y trabaja 3 más
- **THEN** el tiempo dedicado es 13 minutos

#### Scenario: Cierre de la app
- **WHEN** el usuario cierra la app con una sesión activa y la abre al día siguiente
- **THEN** la sesión aparece en pausa, lista para reanudar, y el tiempo dedicado no incluye la noche

### Requirement: Session notes
El usuario SHALL poder escribir notas durante la sesión; se guardan en la sesión mientras está abierta.

#### Scenario: Notas persistidas
- **WHEN** escribe una nota, pausa y reanuda tras reiniciar la app
- **THEN** la nota sigue en la sesión

### Requirement: New cards during a session
El usuario SHALL poder crear tarjetas durante la sesión con el editor normal de tarjetas (mismas validaciones), con el dominio y el tema de la sesión prerrellenados. La tarjeta creada SHALL enlazarse a la sesión como concepto nuevo.

#### Scenario: Tarjeta creada
- **WHEN** durante la etapa Input crea la tarjeta "Cursus honorum"
- **THEN** la tarjeta existe en la biblioteca y el registro de la sesión la lista como concepto nuevo creado en la sesión

### Requirement: Session completion and reflection
El usuario SHALL poder terminar la sesión en cualquier momento; las etapas no realizadas quedan como no realizadas. Al terminar SHALL poder registrar qué le costó, una reflexión libre y su confianza percibida (1-5), todo opcional. Una sesión terminada SHALL ser inmutable y no SHALL poder borrarse.

#### Scenario: Terminar antes
- **WHEN** termina tras la segunda de cuatro etapas
- **THEN** el registro muestra dos etapas completadas y dos no realizadas

#### Scenario: Inmutable
- **WHEN** se intenta modificar o borrar una sesión terminada
- **THEN** la base de datos lo rechaza

### Requirement: Session record
El registro de cada sesión SHALL incluir fecha, duración planificada, tiempo dedicado, dominio, tema u objetivo, origen, etapas con su estado, conceptos estudiados, conceptos nuevos (sin evidencia previa a la sesión o creados en ella), repasos completados (intentos de recuperación, elección u ordenación), tareas completadas (resto de intentos), resultados por dimensión de capacidad, notas, reflexión y confianza.

#### Scenario: Historial de sesiones
- **WHEN** abre el historial de Focus
- **THEN** ve sus sesiones de la más reciente a la más antigua con fecha, dominio, origen, tiempo dedicado y aprendizaje demostrado

### Requirement: Time spent versus demonstrated learning
El resumen SHALL presentar por separado "Tiempo dedicado" y "Aprendizaje demostrado" (recuperaciones acertadas, demoradas acertadas, producciones con rúbrica completa) y SHALL NOT combinarlos en una cifra ni calcular una puntuación global. La UI SHALL indicar que esos resultados son autoevaluados salvo los corregidos automáticamente. La confianza SHALL mostrarse como valoración global percibida, no ligada a ningún intento.

#### Scenario: Tiempo frente a aprendizaje
- **WHEN** el usuario dedica 40 minutos y acierta 3 de 8 recuperaciones
- **THEN** el resumen muestra "40 min dedicados" y, aparte, "3 recuperaciones y reconocimientos acertados de 8", sin porcentaje combinado con el tiempo

### Requirement: Learning history update
Los intentos hechos en la sesión SHALL registrar evidencia en sus tarjetas como en la Fase 3 y enlazarse a la sesión en la misma transacción.

#### Scenario: Historial actualizado
- **WHEN** acierta en sesión una recuperación de "break the ice"
- **THEN** la tarjeta tiene una evidencia de recuperación acertada y el intento aparece en el registro de la sesión

### Requirement: Offline operation
Las sesiones Focus SHALL funcionar sin conexión y sin ningún LLM: todo el cálculo (ámbito, plan, reparto, tiempo, resumen) SHALL hacerse en Rust con la base de datos local.

#### Scenario: Sin red
- **WHEN** el equipo no tiene conexión
- **THEN** el usuario puede iniciar, pausar, completar y consultar sesiones

### Requirement: Video time in the daily plan
Al calcular los minutos hechos esta semana para el plan diario, el sistema SHALL sumar al tiempo de las sesiones Focus el tiempo dedicado en sesiones de vídeo del mismo dominio.

#### Scenario: Vídeo cuenta
- **WHEN** Historia tiene 90 min semanales y esta semana hay 30 min de Focus y 45 de vídeo de Historia
- **THEN** el plan considera que a Historia le quedan 15 minutos

### Requirement: Short start form
El inicio de una sesión a medida SHALL pedir solo el área y la duración, con valores por defecto que permiten empezar con una pulsación. El origen, el tema, el objetivo y las etapas SHALL estar en "Personalizar". Si el plan diario está disponible, SHALL usarse como valor por defecto con su motivo a la vista.

#### Scenario: Empezar sin configurar
- **WHEN** el usuario abre Sesión a medida y pulsa "Empezar sesión"
- **THEN** empieza una sesión con el área y los minutos del plan diario, o los del perfil si no hay plan

#### Scenario: Personalizar
- **WHEN** el usuario pulsa "Personalizar"
- **THEN** puede elegir origen, tema, objetivo, etapas y minutos de cada una como antes

### Requirement: Guided sessions in the history
El historial de sesiones SHALL sumar las respuestas registradas en las sesiones guiadas y SHALL omitir las cifras que no existen, en lugar de mostrar "0 de 0".

#### Scenario: Sesión guiada con aciertos
- **WHEN** el usuario termina una sesión guiada con 5 aciertos de 5
- **THEN** el historial muestra "5 de 5 aciertos"
