## ADDED Requirements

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
