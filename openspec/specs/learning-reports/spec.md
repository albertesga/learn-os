# learning-reports Specification

## Purpose

Informes mensual y anual como instantáneas inmutables, línea de tiempo de hitos y sugerencias por reglas, separando consumo, recuerdo y aplicación.

## Requirements

### Requirement: Monthly report
El sistema SHALL generar un informe mensual con: actividad de aprendizaje, tiempo por dominio, tarjetas añadidas y tarjetas que avanzaron, conocimiento retenido, repasos completados, habilidades practicadas, nuevas aplicaciones, progreso hacia metas, áreas que requieren atención y sugerencias para el mes siguiente. Cada cifra SHALL clasificarse como consumo, recuerdo o aplicación.

#### Scenario: Mes con actividad
- **WHEN** se genera el informe de un mes con repasos, vídeo y una aplicación registrada
- **THEN** el informe separa el tiempo de vídeo (consumo), los repasos correctos (recuerdo) y la aplicación, con las 10 secciones

#### Scenario: Mes sin datos de un dominio
- **WHEN** Humor no tiene actividad en el mes
- **THEN** la sección lo indica como "sin actividad" y no muestra una cifra de rendimiento

### Requirement: Reports reflect real records
Las cifras del informe SHALL derivarse de los registros del periodo y SHALL coincidir con las analíticas del mismo periodo. Planificado y completado SHALL presentarse como cifras distintas.

#### Scenario: Coherencia
- **WHEN** el usuario compara el informe con la analítica del mismo mes
- **THEN** los recuentos coinciden

### Requirement: Rule-based suggestions
Las sugerencias SHALL generarse por reglas deterministas sin IA, y cada una SHALL indicar la regla y los datos que la originan. Un resultado con observaciones insuficientes SHALL generar una sugerencia de recoger datos, no una conclusión.

#### Scenario: Repasos vencidos
- **WHEN** hay más repasos vencidos que el umbral
- **THEN** se sugiere una sesión de repaso citando el número de repasos vencidos

### Requirement: Yearly report
El sistema SHALL generar un informe anual con tarjetas añadidas y conexiones, mayores logros de retención, progresión en Inglés (historial de autoevaluaciones, sin inferir nivel por tarjetas), desarrollo de Historia, práctica retórica, portafolio de Humor, conexiones de aprendizaje más importantes y metas a largo plazo alcanzadas.

#### Scenario: Inglés sin inferencia
- **WHEN** el usuario tiene muchas tarjetas de inglés y una sola autoevaluación
- **THEN** el informe muestra la autoevaluación con su fecha y no deduce un nivel

### Requirement: Milestone timeline
El sistema SHALL ofrecer una línea de tiempo cronológica de hitos de conocimiento y personales, combinando hitos derivados de registros y hitos creados por el usuario. Los hitos manuales corregidos SHALL conservarse como versiones, sin sobrescribir.

#### Scenario: Hito manual
- **WHEN** el usuario añade "Primer debate en público"
- **THEN** aparece en su fecha en la línea de tiempo junto a los hitos derivados

### Requirement: Immutable snapshots
Cada informe generado SHALL guardarse como instantánea inmutable. Regenerar un periodo SHALL crear una nueva instantánea sin modificar las anteriores.

#### Scenario: Regenerar
- **WHEN** el usuario regenera el informe de marzo tras añadir datos
- **THEN** existen dos instantáneas de marzo con sus fechas de generación

### Requirement: Retention by elapsed days
Los logros de retención SHALL medirse por los días transcurridos entre el repaso anterior y una respuesta correcta dada de memoria. SHALL NOT usar el intervalo programado para el repaso siguiente.

#### Scenario: Acierto reciente con intervalo largo
- **WHEN** una tarjeta se acierta 3 días después del repaso anterior y el siguiente queda para dentro de 40
- **THEN** el informe dice que se recordó tras 3 días

### Requirement: Cards that advanced
El recuento de tarjetas que avanzaron SHALL incluir solo cambios a Recuperado o a un estado superior desde otro inferior. Añadir tarjetas SHALL mostrarse aparte y SHALL NOT llamarse aprendizaje ni crecimiento del conocimiento.

#### Scenario: Bajada de estado
- **WHEN** una tarjeta consolidada falla y vuelve a "En consolidación"
- **THEN** no cuenta como tarjeta que avanzó
