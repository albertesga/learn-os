## ADDED Requirements

### Requirement: Starter path in the daily plan
Cuando un dominio tiene tarjetas de la ruta de inicio sin evidencia, el bloque de material nuevo de ese dominio SHALL titularse "Ruta de inicio · <módulo>" e incluir el motivo `starter_path` con el módulo y las tarjetas pendientes. El reparto de minutos SHALL NOT cambiar por esta regla.

#### Scenario: Módulo en curso
- **WHEN** Inglés tiene 6 tarjetas sin evidencia del módulo "Verbos base"
- **THEN** el bloque nuevo de Inglés se titula "Ruta de inicio · Verbos base", se puede aceptar en el calendario como cualquier bloque, su sesión Focus de dominio empieza por las tarjetas de la ruta y explica "6 tarjetas pendientes del módulo 2 de la ruta"

### Requirement: Next starter module note
Si un dominio no tiene material nuevo y le quedan módulos de la ruta sin importar, el plan SHALL añadir una nota con el siguiente módulo y dónde importarlo, y SHALL NOT importar nada por sí mismo. La pestaña Hoy SHALL ofrecer el acceso a la Ruta de inicio.

#### Scenario: Nada nuevo y módulos por importar
- **WHEN** Historia no tiene tarjetas nuevas y su módulo 3 está sin importar
- **THEN** el plan no crea bloque nuevo de Historia y muestra la nota "Te queda el módulo 3 de la ruta de Historia", y Hoy ofrece "Abrir la ruta de inicio"
