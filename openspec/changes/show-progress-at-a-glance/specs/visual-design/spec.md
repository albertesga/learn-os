## ADDED Requirements

### Requirement: Plain visible text
La interfaz SHALL omitir los datos sin valor en lugar de mostrar un guion o un separador suelto, y SHALL NOT mostrar términos internos ("módulo", "instantánea", "nodo", claves de dominio) en las pantallas de uso normal.

#### Scenario: Perfil incompleto
- **WHEN** el usuario no ha indicado nombre ni nivel percibido
- **THEN** la ficha del perfil no muestra "· Español" ni "Nivel percibido —"
