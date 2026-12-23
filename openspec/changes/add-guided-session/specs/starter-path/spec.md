## ADDED Requirements

### Requirement: Path as main learning screen
La sección Aprender SHALL mostrar el camino de un dominio como una secuencia visual de temas con tres situaciones (hecho, en curso, por empezar) y el tema recomendado destacado con su motivo. Un tema SHALL contar como hecho cuando todas sus tarjetas tienen al menos una recuperación acertada. Ningún tema SHALL estar bloqueado.

#### Scenario: Saltar adelante
- **WHEN** el usuario abre un tema que no es el recomendado
- **THEN** puede ver sus tarjetas y empezar una sesión con él

### Requirement: Add module on entry
Pulsar "Empezar" en un tema sin importar SHALL añadir todas sus tarjetas en una transacción con las reglas de importación existentes, enlazando los duplicados a la tarjeta del usuario sin modificarla, y SHALL continuar con la sesión sin pantallas intermedias.

#### Scenario: Tema nuevo
- **WHEN** el usuario pulsa "Empezar" en un tema sin importar de 10 tarjetas, una de las cuales ya tenía
- **THEN** se crean 9 tarjetas, la suya queda enlazada sin cambios y empieza la sesión

#### Scenario: Error al añadir
- **WHEN** la importación falla
- **THEN** no se crea ninguna tarjeta y se muestra el motivo con la opción de reintentar

## MODIFIED Requirements

### Requirement: Empty library prompt
Si la biblioteca no tiene tarjetas, Hoy SHALL proponer la primera sesión del tema recomendado de la ruta, con el botón "Empezar sesión".

#### Scenario: Biblioteca vacía
- **WHEN** el usuario termina la bienvenida y la biblioteca está vacía
- **THEN** ve la primera sesión propuesta y puede empezarla con una pulsación
