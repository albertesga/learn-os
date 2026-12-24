## ADDED Requirements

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
