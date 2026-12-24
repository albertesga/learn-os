## ADDED Requirements

### Requirement: Summary by area
La primera pantalla de Progreso SHALL mostrar, junto a los minutos de la semana, cada dominio con sus tarjetas recordadas, en marcha y sin empezar, en una barra y con las cifras escritas. SHALL NOT mostrar un total, una media ni una puntuación que combine dominios, y SHALL llevar al detalle del dominio.

#### Scenario: De un vistazo
- **WHEN** el usuario tiene 12 tarjetas de Historia recordadas y 30 en marcha de 330
- **THEN** ve en Historia "12 recordadas, 30 en marcha" sobre 330 y una barra con esas partes

#### Scenario: Ver el detalle
- **WHEN** pulsa Historia en el resumen
- **THEN** se abre Evolución en Historia

### Requirement: Bundled cards are not the user's own
Los recuentos de tarjetas añadidas (Evolución, informes y "Tarjetas añadidas hace poco") SHALL contar solo las creadas por el usuario y SHALL NOT contar las que trae la app, aunque se importen en el periodo.

#### Scenario: Añadir todos los temas
- **WHEN** el usuario importa los 20 temas de Humor y crea 1 tarjeta propia
- **THEN** Evolución muestra 1 tarjeta tuya añadida en Humor

### Requirement: Comparisons in plain language
Las comparaciones entre periodos SHALL redactarse sin abreviaturas estadísticas ("n =", "pp"), indicando cuántas respuestas hay en cada periodo. Cada proporción SHALL llevar una barra además de la cifra.

#### Scenario: Pocos datos
- **WHEN** un indicador tiene 4 respuestas y hacen falta 10
- **THEN** la pantalla muestra el porcentaje, dice que son 4 respuestas y que hacen falta 10 en cada periodo para hablar de tendencia

## MODIFIED Requirements

### Requirement: Dashboard
La vista de hoy en Evolución SHALL mostrar el plan de aprendizaje de hoy y los repasos vencidos a la vista, y las sesiones disponibles, los objetivos activos, las tarjetas añadidas hace poco y la actividad reciente en un detalle plegado, con secciones separadas por dominio. Lo planificado y lo completado SHALL mostrarse como cifras distintas.

#### Scenario: Planificado y completado
- **WHEN** hay 3 sesiones planificadas hoy y 1 completada
- **THEN** el panel muestra "1 completada de 3 planificadas" y no un porcentaje sin sus dos cifras

#### Scenario: Sin fuente de metas
- **WHEN** aún no existe el módulo de metas
- **THEN** la sección de metas indica que no hay datos y no muestra 0 %
