# knowledge-extraction Specification

## Purpose

Propuestas deterministas de tarjetas a partir de lo que el usuario escribió en una fuente (conceptos, citas, marcas), sin LLM ni texto inventado; cada tarjeta se crea solo tras la aprobación expresa del usuario.

## Requirements

### Requirement: Deterministic candidate generation
El sistema SHALL generar propuestas de tarjeta desde una fuente sin LLM: una por cada concepto principal, una por cada cita activa y una por cada marca de tiempo activa con etiqueta. Cada propuesta SHALL contener solo texto presente en la fuente (concepto, texto de la cita, etiqueta y nota de la marca) y SHALL indicar su origen. Si la fuente no tiene conceptos, citas ni marcas con etiqueta, SHALL indicar qué añadir en lugar de generar propuestas vacías.

#### Scenario: Documental del Imperio romano
- **WHEN** el documental tiene los conceptos "Pax Romana" y "cursus honorum", una cita y la marca 12:30 "Batalla de Actium"
- **THEN** se generan cuatro propuestas, cada una con su origen, y ninguna incluye definiciones que no estén en la fuente

#### Scenario: Fuente vacía
- **WHEN** el usuario pide propuestas de una fuente sin conceptos, citas ni marcas
- **THEN** el sistema no genera propuestas e indica que añada conceptos, citas o marcas

### Requirement: Idempotent regeneration
Regenerar propuestas SHALL NOT duplicar una propuesta con el mismo origen, esté pendiente, aprobada o descartada.

#### Scenario: Regenerar tras añadir un concepto
- **WHEN** el usuario añade un concepto y regenera
- **THEN** solo aparece una propuesta nueva

### Requirement: Manual candidates
El usuario SHALL poder añadir propuestas manuales a una fuente con título y, opcionalmente, una cita o marca de esa fuente como origen.

#### Scenario: Vocabulario visto en el documental
- **WHEN** el usuario añade la propuesta manual "to cross the Rubicon" con origen la marca 25:10
- **THEN** la propuesta aparece pendiente con ese origen

### Requirement: Approval required for every structured item
Ninguna tarjeta SHALL crearse desde una propuesta sin que el usuario la apruebe expresamente. Aprobar SHALL abrir el editor de tarjeta prefijado con la propuesta, exigir dominio y tipo, y al guardar SHALL crear la tarjeta con referencia a la fuente (y a la cita o marca de origen) y marcar la propuesta como aprobada con la tarjeta creada. Descartar SHALL conservar la propuesta como descartada.

#### Scenario: Varias tarjetas de dominios distintos
- **WHEN** el usuario aprueba "Batalla de Actium" como Historia/Acontecimiento y "to cross the Rubicon" como Inglés/Idiom
- **THEN** se crean dos tarjetas en dominios distintos, ambas enlazadas al documental, y la ficha del documental las lista

#### Scenario: Descartar
- **WHEN** el usuario descarta una propuesta
- **THEN** no se crea tarjeta y la propuesta queda como descartada, recuperable

#### Scenario: Cancelar la aprobación
- **WHEN** el usuario abre la aprobación y cancela el editor
- **THEN** la propuesta sigue pendiente y no se crea tarjeta
