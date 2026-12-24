# learning-analytics Specification

## Purpose

Panel principal, analíticas independientes por dominio, vista transversal y comparaciones históricas con incertidumbre explícita, sin puntuaciones globales y separando consumo, recuerdo y aplicación.

## Requirements

### Requirement: Dashboard
La vista de hoy en Evolución SHALL mostrar el plan de aprendizaje de hoy y los repasos vencidos a la vista, y las sesiones disponibles, los objetivos activos, las tarjetas añadidas hace poco y la actividad reciente en un detalle plegado, con secciones separadas por dominio. Lo planificado y lo completado SHALL mostrarse como cifras distintas.

#### Scenario: Planificado y completado
- **WHEN** hay 3 sesiones planificadas hoy y 1 completada
- **THEN** el panel muestra "1 completada de 3 planificadas" y no un porcentaje sin sus dos cifras

#### Scenario: Sin fuente de metas
- **WHEN** aún no existe el módulo de metas
- **THEN** la sección de metas indica que no hay datos y no muestra 0 %

### Requirement: Separation of consumption, recall and application
Todo indicador SHALL declarar su tipo (consumo, recuerdo, aplicación o actividad) y las vistas SHALL agruparlos por tipo. La exposición (tiempo, contenido visto) SHALL NOT presentarse como aprendizaje.

#### Scenario: Documental visto
- **WHEN** el usuario registra una sesión de vídeo sin recuperaciones
- **THEN** suma a consumo y tiempo, y no a recuerdo ni a conocimiento consolidado

### Requirement: Independent domain analytics
Cada dominio (Inglés, Historia, Retórica, Humor y personalizados) SHALL tener su propia analítica con los indicadores definidos en el diseño. Ningún indicador SHALL combinarse entre dominios en un valor único, y SHALL NOT existir puntuación global ni de inteligencia.

#### Scenario: Sin agregado
- **WHEN** el usuario abre la vista transversal
- **THEN** cada indicador aparece en su propio panel y no hay cifra que resuma varios

### Requirement: No proficiency inference from card counts
La analítica de Inglés SHALL NOT inferir nivel CEFR ni dominio del idioma a partir del número de tarjetas. El CEFR SHALL aparecer solo como historial de autoevaluaciones del usuario con su fecha y subdestreza.

#### Scenario: Muchas tarjetas
- **WHEN** el usuario tiene 2.000 tarjetas de vocabulario
- **THEN** se muestran como "vocabulario capturado" y no se sugiere ningún nivel

#### Scenario: Recuerdo de significado y forma
- **WHEN** hay recuperaciones de significado y de forma
- **THEN** se muestran en indicadores separados, cada uno con su n

### Requirement: Rubric transparency
Los resultados de rúbricas SHALL mostrarse por dimensión (distribución y mediana, con n) con el rótulo "Evaluación personal con rúbrica; no es una medida validada externamente". SHALL NOT mostrarse media global de dimensiones.

#### Scenario: Rúbrica de debate
- **WHEN** hay 6 debates evaluados con 4 dimensiones
- **THEN** se muestran 4 distribuciones con el rótulo y ninguna nota total

### Requirement: Humor context
La analítica de Humor SHALL mostrar conteos y evaluaciones personales o externas en contexto y SHALL NOT calcular una puntuación universal ni usar la cantidad generada como medida de calidad.

#### Scenario: Muchas premisas
- **WHEN** el usuario genera 100 premisas en un mes
- **THEN** se muestra el recuento como actividad, sin etiqueta de calidad

### Requirement: Historical period comparison
El sistema SHALL permitir comparar 7 días, 30 días, 90 días, 6 meses, 1 año y todo el tiempo, mostrando periodo previo, periodo actual, cambio absoluto, tendencia y limitaciones de los datos. La agrupación por día SHALL usar la zona horaria local.

#### Scenario: Periodo previo
- **WHEN** se elige 30 días
- **THEN** se comparan los últimos 30 días con los 30 anteriores y se muestran ambos valores y su diferencia absoluta

### Requirement: Uncertainty and minimum comparable observations
Una tendencia SHALL declararse solo si ambos periodos alcanzan el mínimo de observaciones comparables (convención: 10, configurable) y el intervalo de la diferencia excluye 0; en otro caso SHALL mostrarse "Datos insuficientes" o "Sin cambio detectable". Un cambio pequeño con datos insuficientes SHALL NOT interpretarse como mejora.

#### Scenario: Pocos datos
- **WHEN** el recuerdo pasa de 60 % a 70 % con 4 y 5 observaciones
- **THEN** se muestra "Datos insuficientes" sin flecha de mejora

#### Scenario: Cambio con datos suficientes
- **WHEN** hay 80 y 90 observaciones y el intervalo de la diferencia excluye 0
- **THEN** se muestra la dirección del cambio con su intervalo y los n

### Requirement: Derived from real records
Los indicadores SHALL calcularse desde los registros reales y recalcularse bajo demanda; SHALL NOT modificar ni sobrescribir registros históricos, y SHALL funcionar sin red ni APIs externas.

#### Scenario: Offline
- **WHEN** la app se usa sin conexión
- **THEN** el panel y las analíticas se muestran con los mismos datos

### Requirement: Summary by area
La primera pantalla de Progreso SHALL mostrar, junto a los minutos de la semana, cada dominio con sus tarjetas recordadas, en marcha y sin empezar, en una barra y con las cifras escritas. SHALL NOT mostrar un total, una media ni una puntuación que combine dominios, y SHALL llevar al detalle del dominio.

#### Scenario: De un vistazo
- **WHEN** el usuario tiene 12 tarjetas de Historia recordadas y 30 en marcha de 330
- **THEN** ve en Historia "12 recordadas, 30 en marcha" sobre 330 y una barra con esas partes

#### Scenario: Ver el detalle
- **WHEN** pulsa Historia en el resumen
- **THEN** se abre Evolución en Historia

### Requirement: Bundled cards are not the user's own
Los recuentos de tarjetas añadidas (Evolución, informes y "Tarjetas añadidas hace poco") SHALL contar solo las creadas por el usuario y SHALL NOT contar las que trae la app, aunque se importen en el periodo.

#### Scenario: Añadir todos los temas
- **WHEN** el usuario importa los 20 temas de Humor y crea 1 tarjeta propia
- **THEN** Evolución muestra 1 tarjeta tuya añadida en Humor

### Requirement: Comparisons in plain language
Las comparaciones entre periodos SHALL redactarse sin abreviaturas estadísticas ("n =", "pp"), indicando cuántas respuestas hay en cada periodo. Cada proporción SHALL llevar una barra además de la cifra.

#### Scenario: Pocos datos
- **WHEN** un indicador tiene 4 respuestas y hacen falta 10
- **THEN** la pantalla muestra el porcentaje, dice que son 4 respuestas y que hacen falta 10 en cada periodo para hablar de tendencia

### Requirement: Each answer counts once
Los indicadores y los informes SHALL contar una sola vez cada respuesta. Si el usuario corrige una valoración, SHALL contar la corrección y no la original.

#### Scenario: Valoración corregida
- **WHEN** el usuario falla una pregunta y corrige la valoración a acertada
- **THEN** Evolución muestra 1 repaso y 1 acierto, no 2 repasos y 1 acierto

### Requirement: Recall from memory
El porcentaje de recuerdo de un día para otro SHALL contar solo respuestas dadas de memoria en un día local posterior al del repaso anterior. Elegir entre opciones y ordenar hechos en pantalla SHALL NOT contar como recuerdo en ese indicador ni en el de largo plazo.

#### Scenario: Primera sesión
- **WHEN** el usuario acierta 5 preguntas minutos después de leer las tarjetas
- **THEN** el recuerdo de un día para otro aparece sin datos

#### Scenario: Al día siguiente
- **WHEN** al día siguiente contesta de memoria 4 de esas 5 y reconoce otras 3 entre opciones
- **THEN** el recuerdo de un día para otro es 4 de 5
