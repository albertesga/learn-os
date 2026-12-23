## ADDED Requirements

### Requirement: Today suggests one session
Hoy SHALL mostrar una única propuesta principal derivada del primer bloque pendiente del plan diario, con su dominio, tema, número de tarjetas nuevas y repasos, y el motivo en una línea. El plan por bloques SHALL seguir disponible en "Ver plan completo", sin cambios en sus reglas.

#### Scenario: Propuesta con motivo
- **WHEN** el plan da prioridad a Inglés con 6 repasos y 4 tarjetas nuevas
- **THEN** Hoy muestra "Hoy toca inglés", "4 expresiones nuevas y 6 repasos" y el motivo

#### Scenario: Día de descanso
- **WHEN** hoy es día de descanso en el perfil
- **THEN** Hoy lo dice y ofrece "Hacer una sesión corta" sin destacarla como pendiente

## MODIFIED Requirements

### Requirement: Next starter module note
Si un dominio no tiene material nuevo y le quedan módulos de la ruta sin importar, el plan SHALL añadir una nota con el siguiente módulo y SHALL NOT importar nada por sí mismo. La propuesta de Hoy SHALL indicar que al empezar se añadirán las tarjetas de ese módulo, y solo SHALL añadirlas cuando el usuario pulse "Empezar sesión" o entre en el tema.

#### Scenario: Nada nuevo y módulos por importar
- **WHEN** Historia no tiene tarjetas nuevas, su módulo 3 está sin importar y el usuario abre Hoy
- **THEN** la propuesta nombra el módulo 3 y avisa de que se añadirán sus tarjetas, y la biblioteca no cambia hasta que pulsa "Empezar sesión"
