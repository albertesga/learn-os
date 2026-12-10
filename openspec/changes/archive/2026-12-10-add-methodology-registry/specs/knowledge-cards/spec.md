## ADDED Requirements

### Requirement: Learning-engine card types
El dominio Retórica SHALL ofrecer además los tipos afirmación, evidencia, garantía y contraargumento, y el tipo "Argumento" SHALL incluir los campos de Toulmin (afirmación, datos, garantía, respaldo, cualificador, refutación). El dominio Historia SHALL ofrecer además el tipo periodo. Las tarjetas existentes de esos tipos SHALL conservar sus valores.

#### Scenario: Argumento con Toulmin
- **WHEN** el usuario crea un "Argumento" con afirmación, datos, garantía y refutación
- **THEN** la ficha muestra los seis campos de Toulmin y los no rellenados quedan vacíos

#### Scenario: Tarjetas anteriores intactas
- **WHEN** se aplica la migración sobre una base con argumentos creados en la Fase 2
- **THEN** sus campos anteriores conservan sus valores
