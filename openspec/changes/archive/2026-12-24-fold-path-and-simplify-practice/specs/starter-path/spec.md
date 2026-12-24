## ADDED Requirements

### Requirement: Path in folding blocks
El camino de un dominio SHALL dividirse en sus bloques (épocas en Historia, etapas en los demás). Cada bloque SHALL mostrar título, número de temas, avance en tarjetas recordadas y, si sus temas lo tienen, el nivel orientativo que cubre. Al abrir el camino SHALL verse desplegado solo el bloque del tema recomendado; el usuario SHALL poder abrir y cerrar cualquiera.

#### Scenario: Abrir el camino
- **WHEN** el usuario abre Historia y el tema recomendado es de "Roma"
- **THEN** ve los 13 bloques con su avance y solo "Roma" muestra sus temas

#### Scenario: Mirar otro bloque
- **WHEN** el usuario pulsa la cabecera de "Siglo XIX"
- **THEN** se despliegan sus temas y puede entrar en cualquiera

#### Scenario: Niveles en Inglés
- **WHEN** un bloque de Inglés tiene temas A1 y A1–A2
- **THEN** su cabecera indica "A1–A2" y los temas no repiten el nivel
