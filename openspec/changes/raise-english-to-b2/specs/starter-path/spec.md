## MODIFIED Requirements

### Requirement: English level floor
Los módulos de Inglés cuyo nivel orientativo queda por debajo del nivel actual declarado en el perfil SHALL mostrarse como "repaso opcional" y SHALL NOT recomendarse; seguirán siendo importables. Si el perfil declara un objetivo superior al nivel actual, SHALL tratarse igual a los módulos cuyo tramo no pasa del nivel actual, aunque estén empezados.

#### Scenario: Nivel B1 de inglés
- **WHEN** el perfil declara nivel actual B1 en Inglés y ningún objetivo superior
- **THEN** los módulos A1 y A2 aparecen como "repaso opcional" y se recomienda, entre los módulos cuyo tramo incluye B1, el de mayor afinidad (en empate, el primero de la ruta)

#### Scenario: De B1 a B2
- **WHEN** el perfil declara nivel actual B1 y objetivo B2
- **THEN** los módulos que acaban en A1, A2 o B1 aparecen como "repaso opcional" y se recomienda uno cuyo tramo empieza en B1 o antes y pasa de B1

#### Scenario: Tema empezado por debajo del objetivo
- **WHEN** el usuario tiene a medias un módulo A2–B1 y declara nivel B1 con objetivo B2
- **THEN** se recomienda un módulo que lleva a B2 y los repasos del módulo empezado siguen saliendo cuando vencen

### Requirement: Profile affinity
Cada módulo SHALL declarar las opciones del dominio con las que es afín y si es un módulo base. El siguiente módulo recomendado SHALL elegirse de forma determinista en este orden: módulo empezado con tarjetas pendientes, módulos añadidos sin empezar y, si no hay, módulos sin añadir; dentro de cada grupo, módulos base, nivel de Inglés, importancia de las opciones afines en el perfil y orden de la ruta. Con un objetivo de Inglés superior al nivel actual, los módulos que llevan a él SHALL competir en un solo grupo, estén o no añadidos. SHALL mostrar su motivo con los datos del perfil que lo causan.

#### Scenario: Interés en Roma
- **WHEN** el perfil marca "Civilización romana" con importancia 5 y "Edad Media" con 2, y ya está importado el módulo base de Historia
- **THEN** se recomienda la primera etapa de Roma con el motivo "Afín a tu interés Civilización romana (importancia 5)"

#### Scenario: En curso antes que afín
- **WHEN** hay un módulo empezado con tarjetas pendientes y otro más afín sin importar
- **THEN** se sigue recomendando el módulo en curso

#### Scenario: Toda la biblioteca añadida
- **WHEN** el usuario declara nivel B2, tiene todos los temas de Inglés añadidos y no ha empezado ninguno
- **THEN** se recomienda un tema cuyo tramo incluye B2 y no el primero de la ruta

#### Scenario: Programa nuevo con la biblioteca antigua
- **WHEN** el usuario declara nivel B1 y objetivo B2, tiene añadidos todos los temas de la versión anterior y no declara intereses
- **THEN** se recomienda el primer tema del programa "De B1+ a B2" y empezar la sesión lo añade

## ADDED Requirements

### Requirement: Programme from B1+ to B2
El paquete SHALL incluir un programa de 24 temas de nivel orientativo B1–B2 en cinco bloques centrados en hablar: soltura, contar y describir, opinar y argumentar, precisión, y trabajo y vida adulta. Cada tema SHALL tener diez tarjetas y al menos dos tareas de hablar. Los temas publicados antes SHALL conservar su clave y sus tarjetas.

#### Scenario: Abrir la ruta de Inglés
- **WHEN** el usuario abre el camino de Inglés
- **THEN** ve los cinco bloques "B2 · …" antes de "Contar y argumentar", con su avance

#### Scenario: Actualizar con temas ya añadidos
- **WHEN** el usuario actualiza la app con los 46 temas anteriores añadidos
- **THEN** sus tarjetas e historial siguen igual y los 24 temas nuevos aparecen por añadir
