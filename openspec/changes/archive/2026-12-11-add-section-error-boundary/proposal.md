## Why
Tito informó de que la sección Progreso falló y no podía volver atrás. La app no tenía ningún límite de errores de React: una excepción al pintar cualquier pantalla desmontaba el árbol completo, barra lateral incluida, y dejaba la ventana en blanco sin forma de navegar salvo reiniciar la app.

## What Changes
- Componente `ErrorBoundary` reutilizable con mensaje, detalle del error, botón **Reintentar** y botón para salir a otra sección.
- Cada sección se pinta dentro de su propio límite, con la clave de la sección: la barra lateral queda fuera y sigue funcionando, y al cambiar de sección el límite se reinicia.
- Un límite de último recurso alrededor de toda la app con botón **Recargar**.

## Capabilities
### Modified Capabilities
- `app-shell`

## Sensibilidad
- Datos/esquema: no.
- Migraciones: no.
- Permisos/capabilities: no.
- Seguridad (CSP, updater, secretos, privacidad): no — el detalle del error solo se muestra en local.
