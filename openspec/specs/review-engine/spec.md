# review-engine Specification

## Purpose

Repaso espaciado con FSRS de las preguntas declarativas, cola diaria con carga controlable, historial inmutable de repasos y política de consolidación basada en evidencia por estado de conocimiento.

## Requirements

### Requirement: FSRS for compatible prompts only
El sistema SHALL programar con FSRS (librería oficial `fsrs`, parámetros por defecto de FSRS-6) [FSRS] solo las preguntas activas con programador `fsrs`. Las preguntas `skill` y `none` SHALL NOT recibir estado de memoria ni probabilidad de recuerdo de FSRS. Cada repaso SHALL guardar la versión del algoritmo y los parámetros usados.

#### Scenario: Pregunta declarativa
- **WHEN** el usuario valora "Bien" la pregunta "¿Qué significa «to make ends meet»?"
- **THEN** la pregunta recibe un nuevo estado FSRS (estabilidad, dificultad) y una fecha de próximo repaso

#### Scenario: Producción excluida
- **WHEN** se lista la cola FSRS de una tarjeta con una pregunta de producción oral
- **THEN** esa pregunta no aparece en la cola FSRS

### Requirement: Automatic review generation
Cada pregunta FSRS nueva SHALL quedar disponible como "nueva" sin intervención del usuario, y tras cada repaso el sistema SHALL calcular su próximo repaso. Fallar ("Otra vez") SHALL volver a mostrar la pregunta ese mismo día tras un paso de reaprendizaje (10 minutos, convención configurable). Los intervalos SHALL limitarse a un máximo (365 días, convención configurable).

#### Scenario: Fallo
- **WHEN** el usuario valora "Otra vez" a las 10:00
- **THEN** la pregunta vuelve a estar pendiente a partir de las 10:10

### Requirement: Review ratings
Cada repaso FSRS SHALL valorarse con Otra vez, Difícil, Bien o Fácil (atajos 1–4). La respuesta rápida SHALL requerir solo la valoración; el detalle opcional SHALL permitir comentario, dificultad percibida (1–5) y respuesta escrita. El sistema SHALL registrar valoración y hora, y el tiempo desde mostrar la pregunta hasta valorar.

#### Scenario: Respuesta rápida
- **WHEN** el usuario pulsa 3 tras ver la respuesta
- **THEN** se guarda "Bien" con la hora y el tiempo de respuesta, sin pedir más datos

### Requirement: Recall before answer
La sesión de repaso SHALL mostrar el enunciado y pedir un intento (mental, escrito o interacción del tipo) antes de mostrar la respuesta; las valoraciones SHALL habilitarse solo tras mostrarla. En opción múltiple, huecos y cronología la app SHALL corregir y proponer la valoración (Otra vez si falla), que el usuario puede cambiar [ROEDIGER-KARPICKE-2006].

#### Scenario: Huecos fallados
- **WHEN** el usuario escribe "make end meets" en el hueco
- **THEN** la app marca el error, muestra la respuesta y propone "Otra vez"

### Requirement: Immutable review history
Cada repaso SHALL guardarse como registro inmutable con: tarjeta, pregunta, nº de intento, valoración y resultado, fecha, dificultad (FSRS y percibida), tiempo de respuesta si se midió, comentario, estado de memoria antes y después y próximo repaso programado. Los registros SHALL NOT modificarse ni borrarse; una corrección SHALL crear un registro nuevo que anula el anterior, y el estado actual SHALL recalcularse reproduciendo el historial válido.

#### Scenario: Corregir una valoración
- **WHEN** el usuario corrige un "Otra vez" pulsado por error a "Bien"
- **THEN** el historial conserva ambos registros, el primero figura como anulado y el próximo repaso se recalcula

#### Scenario: Reconstrucción
- **WHEN** se reproduce el historial válido de una pregunta desde cero
- **THEN** el estado y el próximo repaso coinciden con los guardados

### Requirement: Review evidence on the card
Cada repaso SHALL registrar evidencia de recuperación en la tarjeta (Otra vez = fallo, Difícil = parcial, Bien y Fácil = acierto), con origen "repaso" y la pregunta y estado de conocimiento. Un repaso SHALL NOT registrar evidencia de aplicación.

#### Scenario: Recordar no es aplicar
- **WHEN** el usuario acierta 10 repasos de una expresión
- **THEN** la tarjeta tiene 10 recuperaciones y 0 aplicaciones

### Requirement: Review load settings
El usuario SHALL poder configurar: máximo de repasos al día, máximo de minutos al día, preguntas nuevas al día, ventanas preferidas (franjas horarias locales), retención deseada (0,70–0,97) y prioridad por dominio. Valores por defecto (convenciones, no recomendaciones científicas): 100 repasos, 30 minutos, 10 nuevas, sin ventanas, retención 0,90, prioridad normal.

#### Scenario: Ajustes
- **WHEN** el usuario fija 40 repasos y 15 minutos al día
- **THEN** la cola de hoy no supera ninguno de los dos límites

### Requirement: Daily queue with priorities
La cola diaria SHALL construirse de forma determinista: primero las preguntas vencidas ordenadas por prioridad (tarjeta y dominio), después por atraso relativo (días vencidos / intervalo) y menor retención estimada; después las nuevas hasta el límite diario. SHALL respetar el máximo de repasos y de minutos (tiempo estimado por la mediana del usuario por tipo de pregunta; 20 s si no hay datos, convención).

#### Scenario: Lo importante primero
- **WHEN** hay 150 vencidas y el límite es 100
- **THEN** la cola contiene las 100 de mayor prioridad y atraso, y las 50 restantes quedan aplazadas con su motivo

### Requirement: New items limited under backlog
Si las vencidas pendientes superan el máximo diario, el sistema SHALL no introducir preguntas nuevas ese día y SHALL indicarlo. Una tarjeta nueva SHALL introducir como máximo sus preguntas de reconocimiento y recuerdo de significado el primer día; las de forma y uso en contexto, a partir del día siguiente.

#### Scenario: Atraso
- **WHEN** hay 120 vencidas con límite 100
- **THEN** la cola no incluye nuevas y muestra "Nuevas pausadas hasta reducir el atraso"

### Requirement: Postponement with explanation
El usuario SHALL poder posponer una pregunta, una tarjeta o lo que queda de hoy (1, 3 o 7 días o fecha). Posponer SHALL registrarse como evento inmutable, SHALL NOT contar como repaso ni alterar el estado de memoria. La app SHALL explicar qué se ha aplazado (automática o manualmente), cuántas, por qué motivo y cuántos días tardaría en ponerse al día con los límites actuales.

#### Scenario: Explicación
- **WHEN** el usuario abre "Aplazados"
- **THEN** ve, por ejemplo, "50 aplazadas: 35 por límite diario, 15 pospuestas por ti; al ritmo actual te pondrás al día en 2 días"

### Requirement: Preferred review windows
Si hay ventanas preferidas, la pantalla Repaso y el plan diario SHALL indicar si el momento actual está dentro o fuera de una ventana y cuándo empieza la siguiente. Las ventanas SHALL NOT bloquear repasar fuera de ellas.

#### Scenario: Fuera de ventana
- **WHEN** la ventana es 08:00–09:00 y son las 12:00
- **THEN** la pantalla muestra "Fuera de tu ventana de repaso (próxima: mañana 08:00)" y permite repasar

### Requirement: Question-level memory view
La tarjeta SHALL mostrar por pregunta: estado de conocimiento, programador, repasos, último resultado, intervalo actual, próximo repaso e historial completo. Para preguntas FSRS SHALL mostrar la retención estimada como "estimación del modelo FSRS", no como medida de lo que el usuario sabe.

#### Scenario: Historial por pregunta
- **WHEN** el usuario abre el historial de "¿Cómo se dice «llegar a fin de mes»?"
- **THEN** ve cada repaso con fecha, valoración, tiempo, comentario y próximo repaso programado

### Requirement: Consolidation policy by content type
El estado de consolidación SHALL seguir una política configurable por tipo de tarjeta (con valor por defecto genérico): qué estados de conocimiento se exigen, aciertos tras un intervalo mínimo por estado y si se exige aplicación. Los hitos SHALL ser: Capturado, Comprendido, Practicado, Recuperado con éxito, Recuperado tras un intervalo largo, Aplicado y Consolidado. Las reglas son convenciones de producto, no certezas científicas [CEPEDA-2006].

#### Scenario: Expresión sin producción oral
- **WHEN** la política de "Expresión" exige significado, forma y uso en contexto con aciertos tras ≥21 días y una aplicación, y el usuario solo tiene aciertos de significado
- **THEN** la tarjeta no puede marcarse Consolidada y la app enumera los estados que faltan

### Requirement: Honest status language
Los textos de estado y progreso SHALL presentarse como indicadores basados en el historial del usuario y SHALL NOT afirmar que algo "está memorizado" ni dar porcentajes de dominio global.

#### Scenario: Texto de consolidado
- **WHEN** una tarjeta alcanza Consolidado
- **THEN** el texto dice "Consolidado según tu política (evidencia registrada)" y no "memorizado"

### Requirement: Offline and deterministic
El motor SHALL funcionar sin red y sin LLM, y para el mismo historial y ajustes SHALL producir la misma cola y los mismos intervalos (sin aleatoriedad en los intervalos).

#### Scenario: Sin conexión
- **WHEN** el equipo no tiene red
- **THEN** la cola, los repasos y la programación funcionan igual

### Requirement: One-action review screen
La pantalla Repasar SHALL mostrar como título cuántas preguntas tocan hoy y un único botón principal para empezarlas. El recuento por motivos, las preguntas aplazadas, los límites y las habilidades SHALL ser accesibles sin ocupar la primera vista. Las preguntas nuevas que todavía no tocan SHALL NOT presentarse como atraso.

#### Scenario: Biblioteca grande recién añadida
- **WHEN** hay 10 preguntas nuevas para hoy, ninguna vencida y miles sin introducir
- **THEN** la pantalla dice "10 preguntas para hoy" y que las nuevas entran poco a poco, sin la cifra total como aviso

#### Scenario: Atraso real
- **WHEN** 50 preguntas vencidas no caben hoy
- **THEN** la pantalla dice que 50 repasos quedan para otro día y en cuántos días se pondría al día con sus límites

#### Scenario: Nada para hoy
- **WHEN** no hay preguntas para hoy
- **THEN** la pantalla lo dice y ofrece hacer un ejercicio
