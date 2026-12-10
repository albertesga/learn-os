# learning-domains Specification

## Purpose

Catálogo extensible de dominios de aprendizaje y sus opciones (temas, periodos, capacidades, estilos), configuración por dominio y objetivos de nivel, sin cambios de esquema al añadir dominios.

## Requirements

### Requirement: Built-in domains
El sistema SHALL ofrecer los dominios iniciales Inglés, Historia, Retórica y Humor, cada uno con su catálogo de opciones (subáreas, periodos, capacidades o estilos) definido como datos.

#### Scenario: Catálogo inicial
- **WHEN** el usuario abre el paso de dominios por primera vez
- **THEN** ve los cuatro dominios y, para cada uno, las opciones del enunciado de la Fase 1

### Requirement: Custom domains and options
El usuario SHALL poder crear dominios personalizados y añadir temas u opciones personalizadas a cualquier dominio sin que cambie el esquema de datos. Los nombres duplicados (sin distinguir mayúsculas) dentro del mismo ámbito SHALL rechazarse.

#### Scenario: Nuevo dominio
- **WHEN** el usuario crea el dominio "Filosofía"
- **THEN** aparece junto a los iniciales y se puede configurar igual que ellos

#### Scenario: Tema personalizado de historia
- **WHEN** el usuario añade "Imperio otomano" en Historia
- **THEN** queda seleccionado y persiste tras reiniciar

#### Scenario: Duplicado
- **WHEN** el usuario crea un dominio llamado "english" existiendo "English"
- **THEN** el sistema rechaza la creación con un mensaje claro

### Requirement: Per-domain configuration
Para cada dominio seleccionado el usuario SHALL poder configurar: interés (1–5), nivel percibido (1–5), resultado deseado (texto), minutos semanales, formato preferido (Focus, Video, Walk & Talk) y temas de interés. Los dominios seleccionados SHALL tener un ranking de importancia sin empates.

#### Scenario: Ranking
- **WHEN** el usuario mueve Historia por encima de Inglés
- **THEN** Historia tiene prioridad 1 e Inglés prioridad 2, sin huecos ni empates

### Requirement: English proficiency profile
El perfil de inglés SHALL permitir un nivel CEFR global actual opcional y un objetivo (A1–C2), y un nivel actual opcional y una prioridad por subdestreza (vocabulario, listening, speaking, pronunciación, gramática, expresiones naturales, fluidez, inglés profesional, inglés social). La interfaz SHALL indicar que el CEFR es un marco de referencia y no un diagnóstico.

#### Scenario: Niveles desiguales
- **WHEN** el usuario indica B2 en listening y B1 en speaking
- **THEN** ambos valores se guardan por separado y el resumen los muestra

#### Scenario: Nivel editable
- **WHEN** el usuario cambia su nivel global de B1 a B2 desde el resumen
- **THEN** el nuevo valor persiste y el anterior queda en el historial

#### Scenario: Objetivo por debajo del actual
- **WHEN** el objetivo CEFR es inferior al nivel actual
- **THEN** el sistema avisa pero permite guardar
