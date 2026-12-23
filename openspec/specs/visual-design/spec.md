# visual-design Specification

## Purpose

Aspecto de la app: color y escena por dominio, tipografía, tamaños, contraste, modo oscuro y movimiento.

## Requirements

### Requirement: Domain identity
Cada dominio inicial SHALL tener un color y una escena ilustrada propios, usados de forma uniforme en Hoy, el camino, los ejercicios y el progreso. Un dominio personalizado SHALL recibir un color y una escena genérica sin cambios de código. El color SHALL NOT ser el único medio para distinguir un dominio o un resultado.

#### Scenario: Dominio personalizado
- **WHEN** el usuario crea el dominio "Filosofía"
- **THEN** aparece con un color asignado, la escena genérica y su nombre visible

### Requirement: Local fonts and art
Tipografías, iconos e ilustraciones SHALL ir empaquetados en la app y SHALL NOT pedirse a la red.

#### Scenario: Sin conexión
- **WHEN** el usuario abre la app sin internet
- **THEN** ve las mismas tipografías e ilustraciones

### Requirement: Accessible in light and dark
La interfaz SHALL ofrecer modo claro y oscuro según el sistema, contraste de texto de al menos 4,5:1 (3:1 en texto grande), foco visible, controles de al menos 44 px en la navegación y las sesiones, y SHALL suprimir las animaciones con movimiento reducido activado.

#### Scenario: Modo oscuro
- **WHEN** el sistema está en modo oscuro
- **THEN** todas las secciones usan la paleta oscura y ningún texto baja del contraste mínimo

#### Scenario: Movimiento reducido
- **WHEN** el sistema pide reducir el movimiento
- **THEN** las transiciones no se animan

### Requirement: Usable at minimum window size
Ninguna sección SHALL necesitar desplazamiento horizontal de página con la ventana mínima de 900 px de ancho.

#### Scenario: Ventana mínima
- **WHEN** la ventana mide 900 px de ancho
- **THEN** la barra y el contenido caben sin desplazamiento horizontal
