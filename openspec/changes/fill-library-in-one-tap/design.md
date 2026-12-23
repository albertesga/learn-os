## Decisions
- **Empezado = alguna tarjeta con evidencia.** Antes bastaba con que estuviera importado, y con todo importado la ruta ignoraba nivel e intereses.
- **Orden desde el paquete, no desde la fila guardada.** `starter_pack_item` es inmutable y conserva la posición con la que se importó. El orden vigente se calcula por la clave del módulo.
- **Reutilizar fuentes** solo si tienen URL y coinciden tipo, título y URL. No se tocan las fuentes ya duplicadas.
- **Sin resúmenes de importación**: el botón usa la misma transacción que "Empezar" en un tema, con los duplicados enlazados a la tarjeta del usuario.
- **Solo los dominios del perfil**, o todos si no hay ninguno elegido, igual que la ruta.

## Risks
- Importar cientos de tarjetas a la vez: medir el tiempo con la biblioteca entera y mostrar el botón ocupado mientras dura.
