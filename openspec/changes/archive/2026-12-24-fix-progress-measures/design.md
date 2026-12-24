## Definiciones
- **Respuesta vigente**: fila de `review_log` que ninguna otra anula (`voids_id`). Unidad: respuestas.
- **De memoria**: estado distinto de reconocimiento y pregunta distinta de ordenar hechos en pantalla. Es la misma regla que ya usa el estado de la tarjeta.
- **De un día para otro**: respuesta de memoria cuyo día local es posterior al del repaso anterior (`reviewed_at - elapsed_days`). Se comparan días y no 24 horas porque el programador da las fechas por días. La primera respuesta de una pregunta no tiene repaso anterior y no cuenta.
- **Retención lograda**: máximo de `elapsed_days` entre las respuestas vigentes, correctas y de memoria del año, con al menos un día.
- **Avance**: cambio de estado a Recuperado, Aplicado, En consolidación o Consolidado desde un estado inferior.

## Decisiones
- La clave `recall_all` se conserva; cambia su definición y su nombre visible. Los informes guardados son inmutables y mantienen sus cifras.
- `recall_meaning` y `recall_form` siguen incluyendo las respuestas del mismo día: describen el tipo de pregunta, no la retención.
- Sin datos hasta el segundo día de estudio es el resultado correcto, no un fallo.
- Limitación visible nueva: muchos aciertos los valora el usuario y varias respuestas pueden ser de la misma tarjeta, así que el intervalo es orientativo.
