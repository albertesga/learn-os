# app-shell Specification

## Purpose

Arranque de LEARN OS como app de escritorio Tauri 2 local y sin IA, con una capa IPC tipada, errores `{kind, message}` y privilegios mínimos en la webview.

## Requirements

### Requirement: Desktop application shell
La aplicación SHALL arrancar como app de escritorio Tauri 2 con una única ventana `main` que carga el frontend empaquetado, sin cargar contenido remoto.

#### Scenario: Arranque en local
- **WHEN** el usuario abre la aplicación sin conexión a internet
- **THEN** la ventana principal se muestra y la interfaz es usable

### Requirement: Typed IPC layer
Todo acceso del frontend al backend SHALL pasar por wrappers tipados en una única capa IPC, y los errores del backend SHALL llegar al frontend con la forma `{ kind, message }`.

#### Scenario: Error del backend
- **WHEN** un comando del backend falla
- **THEN** el frontend recibe un error con `kind` y `message` y lo muestra sin romper la interfaz

#### Scenario: Diagnóstico
- **WHEN** el frontend llama a `app_info`
- **THEN** recibe la versión de la app y la versión de esquema de la base de datos

### Requirement: Minimal privileges
La ventana `main` SHALL tener solo los permisos imprescindibles y la webview SHALL aplicar una CSP que impida scripts remotos y `unsafe-eval`.

#### Scenario: Script remoto bloqueado
- **WHEN** la webview intenta cargar un script desde un origen remoto
- **THEN** la CSP lo bloquea

### Requirement: AI independence
La aplicación SHALL funcionar por completo sin ninguna API de LLM ni servicio remoto.

#### Scenario: Sin servicios externos
- **WHEN** la app se ejecuta sin red y sin claves de API configuradas
- **THEN** todas las funciones disponibles operan con normalidad
