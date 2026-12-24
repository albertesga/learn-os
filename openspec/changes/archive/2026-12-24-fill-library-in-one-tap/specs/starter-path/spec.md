## MODIFIED Requirements

### Requirement: Profile affinity
Cada módulo SHALL declarar las opciones del dominio con las que es afín y si es un módulo base. El siguiente módulo recomendado SHALL elegirse de forma determinista en este orden: módulo empezado con tarjetas pendientes, módulos añadidos sin empezar y, si no hay, módulos sin añadir; dentro de cada grupo, módulos base, nivel de Inglés, importancia de las opciones afines en el perfil y orden de la ruta. SHALL mostrar su motivo con los datos del perfil que lo causan.

#### Scenario: Interés en Roma
- **WHEN** el perfil marca "Civilización romana" con importancia 5 y "Edad Media" con 2, y ya está importado el módulo base de Historia
- **THEN** se recomienda la primera etapa de Roma con el motivo "Afín a tu interés Civilización romana (importancia 5)"

#### Scenario: En curso antes que afín
- **WHEN** hay un módulo empezado con tarjetas pendientes y otro más afín sin importar
- **THEN** se sigue recomendando el módulo en curso

#### Scenario: Toda la biblioteca añadida
- **WHEN** el usuario declara nivel B2, tiene todos los temas de Inglés añadidos y no ha empezado ninguno
- **THEN** se recomienda un tema cuyo tramo incluye B2 y no el primero de la ruta

### Requirement: Path order for new cards
El sistema SHALL guardar para cada tarjeta importada desde el paquete su módulo y su posición. Al elegir tarjetas nuevas de un dominio, SHALL tomar primero las de la ruta en el orden de módulos de la versión actual del paquete y después el resto por antigüedad. Los módulos por debajo del nivel declarado SHALL ir después de los demás.

#### Scenario: Focus por dominio
- **WHEN** el usuario inicia Focus en Inglés con 30 tarjetas nuevas de la ruta y 5 propias
- **THEN** las primeras tarjetas nuevas son las de la ruta en el orden del paquete

#### Scenario: Tema intercalado en una versión nueva
- **WHEN** una versión nueva coloca un tema antes de otro ya añadido y el usuario lo añade
- **THEN** sus tarjetas nuevas salen antes que las del otro tema

## ADDED Requirements

### Requirement: Fill the library in one tap
La Biblioteca SHALL mostrar cuántos temas y tarjetas de la ruta faltan por añadir en los dominios del usuario y SHALL ofrecer añadirlos todos con una pulsación, en una transacción y con las reglas de duplicados existentes. Añadirlos SHALL NOT cambiar los límites diarios ni contar como aprendido.

#### Scenario: Biblioteca vacía
- **WHEN** el usuario abre la Biblioteca sin tarjetas y pulsa "Añadir todos los temas"
- **THEN** se añaden todas las tarjetas de sus dominios sin evidencia y el aviso desaparece

#### Scenario: Ya estaba todo
- **WHEN** no falta ningún tema por añadir
- **THEN** la Biblioteca no muestra el aviso

#### Scenario: Error al añadir
- **WHEN** la importación falla
- **THEN** no se crea ninguna tarjeta y se muestra el motivo con la opción de reintentar

### Requirement: Shared sources
Al importar tarjetas, una fuente con el mismo tipo, título y URL que otra ya guardada SHALL reutilizarse en lugar de duplicarse.

#### Scenario: Misma página en cinco tarjetas
- **WHEN** se importa un tema con cinco tarjetas que citan la misma página
- **THEN** la Biblioteca guarda una fuente citada por cinco tarjetas
