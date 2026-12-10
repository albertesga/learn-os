# knowledge-organization Specification

## Purpose

Organización de la biblioteca: temas anidados por dominio, colecciones, etiquetas (renombrar y fusionar), favoritos y recientes, sin perder historial.

## Requirements

### Requirement: Nested topics
El usuario SHALL poder crear temas y subtemas anidados a cualquier profundidad, asociados a un dominio o transversales, y asignar varios temas a una tarjeta. Los nombres duplicados bajo el mismo tema padre (sin distinguir mayúsculas ni acentos) SHALL rechazarse. Un tema SHALL poder moverse a otro padre sin crear ciclos.

#### Scenario: Tema en varios niveles
- **WHEN** el usuario crea Historia › Roma › República tardía y asigna a una tarjeta "República tardía" y "Retórica clásica"
- **THEN** la tarjeta aparece al filtrar por cualquiera de los dos temas y por "Roma"

#### Scenario: Ciclo
- **WHEN** el usuario intenta mover "Roma" dentro de "República tardía"
- **THEN** el sistema lo rechaza

### Requirement: Collections
El usuario SHALL poder crear colecciones (anidables, con descripción), añadir una tarjeta a varias colecciones, quitarla y reordenar tarjetas dentro de una colección. Archivar una colección SHALL conservar sus tarjetas.

#### Scenario: Tarjeta en dos colecciones
- **WHEN** el usuario añade "Ethos" a "Preparar charla" y a "Retórica básica"
- **THEN** la tarjeta aparece en ambas colecciones

### Requirement: Tag management
El usuario SHALL poder renombrar y fusionar etiquetas; fusionar SHALL reasignar todas las tarjetas a la etiqueta resultante. Estos cambios SHALL reflejarse en las tarjetas sin crear versiones nuevas de cada una.

#### Scenario: Fusionar
- **WHEN** el usuario fusiona "rome" en "roma"
- **THEN** todas las tarjetas que tenían "rome" tienen "roma" y "rome" desaparece del listado

### Requirement: Favorites and recent items
El usuario SHALL poder marcar tarjetas como favoritas y ver una lista de favoritos y otra de tarjetas abiertas o editadas recientemente (las 20 más recientes). Marcar favorito SHALL NOT crear una versión nueva.

#### Scenario: Recientes
- **WHEN** el usuario abre tres tarjetas seguidas
- **THEN** la lista de recientes las muestra en orden inverso de apertura
