## ADDED Requirements

### Requirement: Core pack coverage
El paquete `core` SHALL cubrir los cuatro dominios iniciales con el mapa de módulos de `design.md`: Inglés en 12 módulos ordenados por nivel orientativo de A1 a C1, Historia en 11 épocas con 3 etapas importables cada una, Retórica en 8 módulos y Humor en 7 módulos de técnicas concretas.

#### Scenario: Ver la ruta de Historia
- **WHEN** el usuario abre la ruta de Historia
- **THEN** ve 11 épocas en orden cronológico, cada una con 3 etapas que puede importar por separado

### Requirement: Card quality rules
Cada tarjeta del paquete SHALL tener título, definición corta, explicación, al menos un ejemplo y al menos dos preguntas de recuperación. Las tarjetas de Historia SHALL tener fecha histórica con precisión y certeza y al menos una fuente de referencia. Las técnicas de Humor SHALL rotularse como heurística práctica.

#### Scenario: Tarjeta sin preguntas
- **WHEN** una tarjeta del paquete tiene una sola pregunta
- **THEN** el test de calidad del paquete falla indicando su `uid`

#### Scenario: Acontecimiento sin fecha
- **WHEN** una tarjeta de Historia no tiene fecha o fuente
- **THEN** el test de calidad falla y la tarjeta no se publica

### Requirement: Unverified content excluded
El contenido que no se haya podido comprobar SHALL NOT incluirse en el paquete; cualquier marca `TODO(verify)` en un archivo del paquete SHALL hacer fallar los tests.

#### Scenario: Marca pendiente
- **WHEN** un archivo del paquete contiene "TODO(verify)"
- **THEN** `cargo test` falla
