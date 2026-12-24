## MODIFIED Requirements

### Requirement: Core pack coverage
El paquete `core` SHALL cubrir los cuatro dominios iniciales con el mapa de módulos de `design.md`, agrupados en bloques con nombre: Inglés de A1 a C1 por situación, Historia desde la Prehistoria hasta el siglo XXI con temas de fuera de Europa, Retórica del argumento al escenario y Humor de la técnica al oficio.

#### Scenario: Ver la ruta de Historia
- **WHEN** el usuario abre la ruta de Historia
- **THEN** ve las épocas en orden cronológico, cada una con sus etapas, que puede empezar por separado, y al final el bloque de Asia, África y América

#### Scenario: Ver la ruta de Inglés
- **WHEN** el usuario abre la ruta de Inglés
- **THEN** ve los temas en bloques con nombre y nivel orientativo creciente

### Requirement: Card quality rules
Cada tarjeta del paquete SHALL tener título, definición corta, explicación, al menos un ejemplo y al menos dos preguntas de recuperación distintas con respuesta. Las tarjetas de Historia SHALL tener fecha histórica con precisión y certeza y al menos una fuente de referencia. Las técnicas de Humor SHALL rotularse como heurística práctica.

#### Scenario: Tarjeta sin preguntas
- **WHEN** una tarjeta del paquete tiene una sola pregunta
- **THEN** el test de calidad del paquete falla indicando su `uid`

#### Scenario: Acontecimiento sin fecha
- **WHEN** una tarjeta de Historia no tiene fecha o fuente
- **THEN** el test de calidad falla y la tarjeta no se publica

## ADDED Requirements

### Requirement: No repeated content
Dos tarjetas del mismo dominio y tipo SHALL NOT compartir título, y dos tarjetas de Inglés SHALL NOT enseñar la misma expresión con el mismo significado.

#### Scenario: Título repetido
- **WHEN** dos temas de Retórica incluyen la tarjeta "Metáfora" del mismo tipo
- **THEN** el test de calidad falla indicando los dos `uid`

### Requirement: Stable identities across versions
Una versión nueva del paquete SHALL conservar la clave de los módulos y el `uid` de las tarjetas publicadas, aunque cambie su posición en la ruta.

#### Scenario: Tema nuevo intercalado
- **WHEN** la versión nueva coloca un tema nuevo entre dos ya publicados
- **THEN** los temas ya añadidos siguen apareciendo como añadidos con su avance
