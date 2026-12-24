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
La ventana `main` SHALL tener solo los permisos imprescindibles y la webview SHALL aplicar una CSP que impida scripts remotos y `unsafe-eval`. Las únicas excepciones de carga remota o de archivos SHALL ser: `frame-src https://www.youtube-nocookie.com` para el reproductor oficial de YouTube y `media-src` para el protocolo `asset`, cuyo ámbito SHALL empezar vacío y ampliarse solo desde el backend con archivos de vídeo que el usuario eligió.

#### Scenario: Script remoto bloqueado
- **WHEN** la webview intenta cargar un script desde un origen remoto
- **THEN** la CSP lo bloquea

#### Scenario: Iframe de otro origen
- **WHEN** la webview intenta cargar un iframe de `https://www.youtube.com` o de cualquier origen distinto de `https://www.youtube-nocookie.com`
- **THEN** la CSP lo bloquea

#### Scenario: Asset fuera de ámbito
- **WHEN** la webview pide `asset://localhost/` con una ruta no autorizada
- **THEN** el backend rechaza la petición

### Requirement: AI independence
La aplicación SHALL funcionar por completo sin ninguna API de LLM ni servicio remoto.

#### Scenario: Sin servicios externos
- **WHEN** la app se ejecuta sin red y sin claves de API configuradas
- **THEN** todas las funciones disponibles operan con normalidad

### Requirement: Section error isolation
Un error inesperado al mostrar una sección SHALL quedar contenido en esa sección: la aplicación SHALL mostrar un mensaje con el detalle del error, un botón para reintentar y un botón para ir a otra sección, y la navegación lateral SHALL seguir funcionando.

#### Scenario: Fallo al pintar una sección
- **WHEN** una sección lanza una excepción al mostrarse
- **THEN** se ve el mensaje "No se pudo mostrar <sección>" con el detalle, y la barra lateral sigue visible

#### Scenario: Salir de la sección rota
- **WHEN** el usuario pulsa el botón de salida o elige otra sección en la barra lateral
- **THEN** la otra sección se muestra con normalidad

#### Scenario: Volver a intentarlo
- **WHEN** el usuario vuelve a la sección que falló o pulsa Reintentar
- **THEN** la sección se vuelve a montar desde cero

### Requirement: Five-section navigation
La navegación principal SHALL tener exactamente cinco secciones (Hoy, Aprender, Practicar, Biblioteca, Progreso) y dos accesos al pie (Capturar y Ajustes), cada uno con icono y texto visibles. La app SHALL abrirse en Hoy.

#### Scenario: Abrir la app
- **WHEN** el usuario con perfil completado abre la app
- **THEN** ve Hoy y una barra con cinco secciones, Capturar y Ajustes

#### Scenario: Teclado
- **WHEN** el usuario recorre la barra con el tabulador y pulsa Intro en Biblioteca
- **THEN** se abre Biblioteca, la barra marca esa sección como actual y sus pestañas se recorren con las flechas

### Requirement: No feature lost
Toda pantalla disponible antes del rediseño SHALL seguir siendo alcanzable en un máximo de dos pulsaciones desde la barra, según el mapa de `design.md`.

#### Scenario: Llegar al grafo
- **WHEN** el usuario abre Biblioteca y pulsa "Mapa de conexiones"
- **THEN** ve el grafo de conocimiento con las mismas funciones que antes

#### Scenario: Llegar a las copias
- **WHEN** el usuario abre Ajustes y pulsa "Datos y copias"
- **THEN** ve la pantalla de exportación, copia y restauración sin cambios de funcionamiento

### Requirement: Progressive disclosure
Las opciones avanzadas de una pantalla (filtros, metodología, parámetros de repaso) SHALL estar plegadas o en Ajustes, y cada pantalla de primer nivel SHALL tener como máximo una acción principal destacada.

#### Scenario: Biblioteca
- **WHEN** el usuario abre Biblioteca
- **THEN** ve sus tarjetas, un buscador y un botón principal, y los filtros están detrás de "Filtrar"

### Requirement: Three practice tabs
La sección Practicar SHALL tener tres pestañas: Ejercicios, Repasar y Sesión a medida. La práctica por metodología SHALL abrirse desde un enlace en Ejercicios y permitir volver.

#### Scenario: Practicar por metodología
- **WHEN** el usuario abre Practicar y pulsa "Practicar por metodología"
- **THEN** ve los métodos, capacidades y portafolio de siempre, con un botón para volver a los ejercicios
