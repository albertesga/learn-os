## ADDED Requirements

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
