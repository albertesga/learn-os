# learning-analytics Specification

## Purpose

Panel principal, analíticas independientes por dominio, vista transversal y comparaciones históricas con incertidumbre explícita, sin puntuaciones globales y separando consumo, recuerdo y aplicación.

## Requirements

### Requirement: Dashboard
El panel principal SHALL mostrar el plan de aprendizaje de hoy, repasos vencidos, sesiones disponibles, metas activas, conocimiento capturado recientemente y actividad reciente, con secciones visualmente separadas por dominio. Lo planificado y lo completado SHALL mostrarse como cifras distintas.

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
