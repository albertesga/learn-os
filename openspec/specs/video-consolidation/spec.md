# video-consolidation Specification

## Purpose
Consolidar una sesión de vídeo: conceptos, propuestas de tarjeta aprobadas por el usuario, verificación, seguimientos e historial.

## Requirements

### Requirement: Consolidation interface
Al terminar una sesión de vídeo la app SHALL mostrar una pantalla de consolidación con: conceptos principales, preguntas clave, notas originales (con minuto), tarjetas a crear, elementos a verificar y repaso de seguimiento. La pantalla SHALL poder reabrirse desde el historial y SHALL mostrar solo contenido escrito por el usuario o presente en la fuente.

#### Scenario: Fin de sesión
- **WHEN** el usuario termina una sesión con 2 conceptos, 1 pregunta y 4 notas
- **THEN** ve la consolidación con esos conceptos, la pregunta y las 4 notas con su minuto

### Requirement: Main concepts confirmation
Los conceptos propuestos SHALL salir de las notas de tipo concepto de la sesión; el usuario SHALL poder editarlos, añadir o quitar, y al confirmar SHALL añadirse a los conceptos principales de la fuente sin duplicados (comparación sin mayúsculas ni espacios extremos).

#### Scenario: Sin duplicar
- **WHEN** la fuente ya tiene "Pax Romana" y el usuario confirma "pax romana" y "Principado"
- **THEN** la fuente queda con "Pax Romana" y "Principado"

### Requirement: Card candidates from the session
El sistema SHALL generar sin LLM una propuesta de tarjeta por cada concepto confirmado, pregunta, elemento de actividades con campo de lista (vocabulario, expresiones, personas, acontecimientos, línea temporal) y marca con etiqueta capturada en la sesión, con el texto escrito por el usuario, el minuto, el dominio de la sesión y un tipo sugerido. Regenerar SHALL NOT duplicar propuestas con el mismo origen.

#### Scenario: Vocabulario a propuestas
- **WHEN** la sesión de Inglés tiene una extracción de vocabulario con "to bolster" y "to wane"
- **THEN** hay dos propuestas pendientes de tipo sugerido "Palabra" con su minuto

#### Scenario: Regenerar
- **WHEN** el usuario reabre la consolidación sin cambios
- **THEN** no aparecen propuestas nuevas

### Requirement: Card confirmation keeps the source
Ninguna tarjeta SHALL crearse sin que el usuario apruebe la propuesta en el editor de tarjeta (requisito "Approval required for every structured item"). La tarjeta SHALL quedar enlazada a la fuente de vídeo y, si la propuesta viene de una marca o cita, a ella; el editor SHALL prefijar el próximo repaso con la fecha de seguimiento si existe.

#### Scenario: Aprobar con marca
- **WHEN** el usuario aprueba la propuesta de la marca 25:10 "Cruce del Rubicón" como Historia/Acontecimiento
- **THEN** se crea la tarjeta enlazada al documental y a la marca 25:10

#### Scenario: No aprobar
- **WHEN** el usuario cierra la consolidación sin aprobar propuestas
- **THEN** no se crea ninguna tarjeta y las propuestas siguen pendientes

### Requirement: Items needing verification
La consolidación SHALL listar las notas "a verificar" y los elementos de "Verificación de fuentes". El usuario SHALL poder marcar cada nota como verificada una sola vez (con fecha); las pendientes SHALL seguir listadas en la sección Vídeo.

#### Scenario: Verificar
- **WHEN** el usuario marca como verificada la nota "¿Fecha exacta de Actium?"
- **THEN** la nota guarda la fecha de verificación y deja de aparecer como pendiente

### Requirement: Follow-up review
El usuario SHALL poder programar uno o más seguimientos de la sesión (mañana, 3 días, 1 semana o fecha personalizada; convenciones). La sección Vídeo SHALL listar los seguimientos vencidos. Hacer un seguimiento SHALL pedir responder de memoria las preguntas clave antes de mostrar las notas [ROEDIGER-KARPICKE-2006] y SHALL ofrecer practicar las tarjetas creadas desde el vídeo con los ejercicios de la Fase 3; completarlo SHALL registrarse con su fecha.

#### Scenario: El seguimiento no puntúa
- **WHEN** el usuario completa un seguimiento
- **THEN** no se crea evidencia ni cambia ningún estado de tarjeta; solo la práctica de tarjetas (Fase 3) genera evidencia

#### Scenario: Seguimiento vencido
- **WHEN** hoy es el día de un seguimiento programado
- **THEN** la sección Vídeo lo muestra y al abrirlo pide responder las preguntas antes de ver las notas

### Requirement: Video session history
La app SHALL listar las sesiones de vídeo (global y por fuente) de la más reciente a la más antigua con fecha, fuente, dominio, tiempo dedicado y, por separado, notas, actividades y tarjetas creadas, sin combinarlos en una puntuación.

#### Scenario: Historial
- **WHEN** el usuario abre el historial de vídeo
- **THEN** ve cada sesión con "Tiempo dedicado" y, aparte, sus recuentos de notas, actividades y tarjetas
