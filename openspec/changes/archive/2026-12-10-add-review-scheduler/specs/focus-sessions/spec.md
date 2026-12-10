## MODIFIED Requirements

### Requirement: Review queue
La cola de repaso de un dominio SHALL ser la cola diaria del motor de repaso filtrada por ese dominio (vencidas y nuevas dentro de los límites de carga). Repasar en Focus SHALL registrar valoraciones Otra vez/Difícil/Bien/Fácil en el historial del motor. Si está vacía, SHALL indicarse y no SHALL poder iniciarse una sesión con ese origen.

#### Scenario: Cola vacía
- **WHEN** ninguna tarjeta de Retórica tiene próximo repaso vencido
- **THEN** el origen "Cola de repaso" aparece deshabilitado con el motivo

#### Scenario: Repaso desde Focus
- **WHEN** el usuario valora "Bien" una pregunta en la etapa de recuperación de una sesión con origen "Cola de repaso"
- **THEN** el repaso queda en el historial del motor y la pregunta recibe su próximo repaso
