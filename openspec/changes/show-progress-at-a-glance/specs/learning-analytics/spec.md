## ADDED Requirements

### Requirement: Summary by area
La primera pantalla de Progreso SHALL mostrar, junto a los minutos de la semana, cada dominio con sus tarjetas recordadas, en marcha y sin empezar, en una barra y con las cifras escritas. SHALL NOT mostrar un total, una media ni una puntuación que combine dominios, y SHALL llevar al detalle del dominio.

#### Scenario: De un vistazo
- **WHEN** el usuario tiene 12 tarjetas de Historia recordadas y 30 en marcha de 330
- **THEN** ve en Historia "12 recordadas, 30 en marcha" sobre 330 y una barra con esas partes

#### Scenario: Ver el detalle
- **WHEN** pulsa Historia en el resumen
- **THEN** se abre Evolución en Historia

### Requirement: Comparisons in plain language
Las comparaciones entre periodos SHALL redactarse sin notación estadística, indicando cuántas respuestas hay en cada periodo. Cada proporción SHALL llevar una barra además de la cifra.

#### Scenario: Pocos datos
- **WHEN** un indicador tiene 4 respuestas y hacen falta 10
- **THEN** la pantalla muestra el porcentaje, dice que son 4 respuestas y que hacen falta 10 en cada periodo para hablar de tendencia
