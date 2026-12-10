# local-storage Specification

## Purpose

Persistencia local de los datos del usuario en SQLite, accesible solo desde el backend, con migraciones versionadas que conservan los registros existentes.

## Requirements

### Requirement: Local SQLite database
Los datos del usuario SHALL persistirse en una base de datos SQLite local, en el directorio de datos de la aplicación del sistema operativo, accesible únicamente desde el backend.

#### Scenario: Persistencia tras reinicio
- **WHEN** se guarda un dato y la aplicación se cierra y se vuelve a abrir
- **THEN** el dato sigue disponible

### Requirement: Versioned migrations
El esquema SHALL evolucionar mediante migraciones numeradas que se aplican al arrancar, cada una de forma atómica, y una migración publicada no SHALL modificarse.

#### Scenario: Base de datos nueva
- **WHEN** la app arranca sin base de datos
- **THEN** se crea y se aplican todas las migraciones en orden

#### Scenario: Base de datos existente
- **WHEN** la app arranca con una base de datos en una versión anterior
- **THEN** se aplican solo las migraciones pendientes y los registros existentes se conservan

#### Scenario: Migración fallida
- **WHEN** una migración falla
- **THEN** sus cambios se revierten, la base de datos queda en la versión anterior y la app informa del error
